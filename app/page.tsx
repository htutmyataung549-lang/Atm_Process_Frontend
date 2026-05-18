"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  History,
  ArrowLeftRight,
  CircleDollarSign,
  CreditCard,
  Loader2,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";

interface Transaction {
  id: number;
  accountNumber: string;
  transactionType:
    | "WITHDRAW"
    | "DEPOSIT"
    | "TRANSFER_IN"
    | "TRANSFER_OUT"
    | string;
  amount: number;
  relatedAccount: string | null;
  createdAt: string;
  remark: string;
}

interface ApiResponse<T> {
  message: string;
  data: T;
}

interface SystemMessage {
  text: string;
  isError: boolean;
}

type TabValue = "withdraw" | "transfer";

export default function AtmDashboard() {
  const [activeTab, setActiveTab] = useState<TabValue>("withdraw");
  const [accountNumber, setAccountNumber] = useState<string>("123456789");
  const [balance, setBalance] = useState<number | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Form States
  const [amount, setAmount] = useState<string>("");
  const [receiverAccount, setReceiverAccount] = useState<string>("");
  const [remark, setRemark] = useState<string>("");

  // Status Messages
  const [message, setMessage] = useState<SystemMessage>({
    text: "",
    isError: false,
  });

  // 1. Core Fetcher (Strictly handles async operations)
  const fetchAccountData = useCallback(
    async (targetAccount: string): Promise<void> => {
      if (!targetAccount) return;
      try {
        const balanceRes = await fetch(
          `http://localhost:8080/api/atm/balance/${targetAccount}`
        );
        if (balanceRes.ok) {
          const balData: ApiResponse<number> = await balanceRes.json();
          setBalance(balData.data);
        }

        const historyRes = await fetch(
          `http://localhost:8080/api/atm/history/${targetAccount}`
        );
        if (historyRes.ok) {
          const histData: ApiResponse<Transaction[]> = await historyRes.json();
          setHistory(histData.data);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // 2. FIXED: Effect uses a macro-task timeout to safely step out of the synchronous render pipeline
  useEffect(() => {
    let isMounted = true;

    // Pushing execution to the next event loop tick avoids cascading render errors completely
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        setIsLoading(true);
        fetchAccountData(accountNumber);
      }
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [accountNumber, fetchAccountData]);

  const handleWithdraw = async (
    e: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    setMessage({ text: "", isError: false });
    setIsLoading(true);

    try {
      const res = await fetch("http://localhost:8080/api/atm/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountNumber,
          amount: parseFloat(amount),
          remark: remark || "ATM Cash Withdrawal",
        }),
      });
      const result: ApiResponse<null> = await res.json();

      if (res.ok && !result.message.toLowerCase().includes("fail")) {
        setMessage({
          text: "Withdrawal completed successfully!",
          isError: false,
        });
        setAmount("");
        setRemark("");
        await fetchAccountData(accountNumber);
      } else {
        setIsLoading(false);
        setMessage({
          text: result.message || "Withdrawal operation failed.",
          isError: true,
        });
      }
    } finally {
      setIsLoading(false);
      setMessage({ text: "Could not connect to the server.", isError: true });
    }
  };

  const handleTransfer = async (
    e: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    setMessage({ text: "", isError: false });
    setIsLoading(true);

    try {
      const res = await fetch("http://localhost:8080/api/atm/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderAccount: accountNumber,
          receiverAccount,
          amount: parseFloat(amount),
          remark: remark || "P2P Transfer",
        }),
      });
      const result: ApiResponse<null> = await res.json();

      if (res.ok && !result.message.toLowerCase().includes("fail")) {
        setMessage({
          text: "Transfer completed successfully!",
          isError: false,
        });
        setAmount("");
        setReceiverAccount("");
        setRemark("");
        await fetchAccountData(accountNumber);
      } else {
        setIsLoading(false);
        setMessage({
          text: result.message || "Transfer operation failed.",
          isError: true,
        });
      }
    } catch (error) {
      setIsLoading(false);
      setMessage({ text: "Could not connect to the server.", isError: true });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Header Card */}
        <Card className="border-none shadow-sm bg-white dark:bg-slate-950">
          <CardContent className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600/10 text-blue-600 rounded-xl dark:bg-blue-500/20">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  NextGen ATM Portal
                </h1>
                <p className="text-xs text-muted-foreground">
                  Secure Node Connection
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Label
                htmlFor="account-select"
                className="text-xs font-semibold text-muted-foreground tracking-wide uppercase"
              >
                Active Node:
              </Label>
              <div className="relative w-full sm:w-48">
                <Input
                  id="account-select"
                  type="text"
                  value={accountNumber}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setAccountNumber(e.target.value)
                  }
                  className="font-mono text-sm tracking-wider pr-8 h-9 focus-visible:ring-blue-500"
                />
                {isLoading && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin absolute right-2.5 top-2.5 text-muted-foreground" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dynamic Portal Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Operations Layout */}
          <div className="md:col-span-1 space-y-6">
            {/* Redesigned Card Graphic Interface */}
            <Card className="relative overflow-hidden bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 border-none text-white shadow-md rounded-2xl aspect-[1.58/1] flex flex-col justify-between p-6">
              <div className="absolute -right-6 -top-6 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400">
                    Net Ledger Balance
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight">
                    {balance !== null ? balance.toLocaleString() : "•••"}{" "}
                    <span className="text-xs font-sans font-normal text-slate-400">
                      MMK
                    </span>
                  </h2>
                </div>
                <div className="p-2 bg-white/5 rounded-lg border border-white/10 backdrop-blur-md">
                  <Wallet className="w-4 h-4 text-blue-400" />
                </div>
              </div>

              <div className="pt-4 border-t border-white/5 flex justify-between items-end">
                <div className="space-y-0.5">
                  <p className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">
                    Account Index ID
                  </p>
                  <p className="font-mono text-xs tracking-widest text-slate-300">
                    •••• •••• {accountNumber.slice(-4)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <div className="w-6 h-4 bg-orange-500/20 rounded-sm border border-orange-500/30" />
                  <div className="w-6 h-4 bg-yellow-500/20 rounded-sm border border-yellow-500/30" />
                </div>
              </div>
            </Card>

            {/* Operational Panel */}
            <Card className="shadow-sm border-slate-100/80 dark:border-slate-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Gate Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs
                  value={activeTab}
                  onValueChange={(v: string) => {
                    setActiveTab(v as TabValue);
                    setMessage({ text: "", isError: false });
                  }}
                  className="w-full"
                >
                  <TabsList className="flex flex-col items-stretch justify-start gap-1 w-full max-w-50 mb-4 bg-slate-100/80 p-1 dark:bg-slate-900 rounded-lg h-auto">
                    <TabsTrigger
                      value="withdraw"
                      className="text-xs px-3 py-2 w-full justify-start data-[state=active]:shadow-sm"
                    >
                      <CircleDollarSign className="w-3.5 h-3.5 mr-1.5 shrink-0" />{" "}
                      Withdraw
                    </TabsTrigger>
                    <TabsTrigger
                      value="transfer"
                      className="text-xs px-3 py-2 w-full justify-start data-[state=active]:shadow-sm"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5 shrink-0" />{" "}
                      Transfer
                    </TabsTrigger>
                  </TabsList>

                  {message.text && (
                    <Alert
                      variant={message.isError ? "destructive" : "default"}
                      className="mb-4 py-2 px-3 border-none bg-slate-50 dark:bg-slate-900"
                    >
                      <AlertDescription
                        className={`text-xs font-semibold ${
                          message.isError
                            ? "text-destructive"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {message.text}
                      </AlertDescription>
                    </Alert>
                  )}

                  <TabsContent value="withdraw">
                    <form onSubmit={handleWithdraw} className="space-y-3.5">
                      <div className="space-y-1">
                        <Label
                          htmlFor="w-amount"
                          className="text-xs text-muted-foreground"
                        >
                          Amount (MMK)
                        </Label>
                        <Input
                          id="w-amount"
                          type="number"
                          required
                          placeholder="0.00"
                          value={amount}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setAmount(e.target.value)
                          }
                          className="h-9 focus-visible:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor="w-remark"
                          className="text-xs text-muted-foreground"
                        >
                          Remark Statement
                        </Label>
                        <Input
                          id="w-remark"
                          type="text"
                          placeholder="ATM Cash Withdrawal"
                          value={remark}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setRemark(e.target.value)
                          }
                          className="h-9 focus-visible:ring-blue-500"
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-9 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {isLoading ? "Executing..." : "Execute Cash Out"}
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="transfer">
                    <form onSubmit={handleTransfer} className="space-y-3.5">
                      <div className="space-y-1">
                        <Label
                          htmlFor="t-target"
                          className="text-xs text-muted-foreground"
                        >
                          Target Account Reference
                        </Label>
                        <Input
                          id="t-target"
                          type="text"
                          required
                          placeholder="Receiver Account ID"
                          value={receiverAccount}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setReceiverAccount(e.target.value)
                          }
                          className="h-9 focus-visible:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor="t-amount"
                          className="text-xs text-muted-foreground"
                        >
                          Amount (MMK)
                        </Label>
                        <Input
                          id="t-amount"
                          type="number"
                          required
                          placeholder="0.00"
                          value={amount}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setAmount(e.target.value)
                          }
                          className="h-9 focus-visible:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor="t-remark"
                          className="text-xs text-muted-foreground"
                        >
                          Remark Statement
                        </Label>
                        <Input
                          id="t-remark"
                          type="text"
                          placeholder="P2P Transfer"
                          value={remark}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setRemark(e.target.value)
                          }
                          className="h-9 focus-visible:ring-blue-500"
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-9 text-xs font-medium bg-slate-950 text-white hover:bg-slate-900 dark:bg-slate-50 dark:text-slate-950"
                      >
                        {isLoading ? "Authorizing..." : "Authorize Transfer"}
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* Ledger Table Section */}
          <Card className="md:col-span-2 shadow-sm border-slate-100/80 dark:border-slate-800 flex flex-col">
            <CardHeader className="pb-3">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-400" /> System
                  Statement Ledger
                </CardTitle>
                <CardDescription className="text-xs">
                  Immutable audit history for active node context
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
              <div className="overflow-x-auto max-h-110 w-full">
                {history.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-muted-foreground space-y-2">
                    <History className="w-6 h-6 opacity-30 animate-pulse" />
                    <p className="text-xs font-medium tracking-wide">
                      No ledger activities logged.
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader className="bg-slate-50/70 dark:bg-slate-900 sticky top-0 z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.04)]">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs py-2.5 font-bold tracking-wide uppercase">
                          Vector Type
                        </TableHead>
                        <TableHead className="text-xs py-2.5 font-bold tracking-wide uppercase text-right">
                          Delta Balance
                        </TableHead>
                        <TableHead className="text-xs py-2.5 font-bold tracking-wide uppercase hidden sm:table-cell">
                          Statement Meta
                        </TableHead>
                        <TableHead className="text-xs py-2.5 font-bold tracking-wide uppercase text-right">
                          Timestamp
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map((tx: Transaction) => {
                        const isDebit =
                          tx.transactionType === "WITHDRAW" ||
                          tx.transactionType === "TRANSFER_OUT";
                        return (
                          <TableRow
                            key={tx.id}
                            className="hover:bg-slate-50/40 dark:hover:bg-slate-900/40 transition-colors border-slate-100/60 dark:border-slate-800"
                          >
                            <TableCell className="py-2.5">
                              <Badge
                                variant="secondary"
                                className={`text-[9px] font-extrabold tracking-wide px-2 py-0.5 rounded ${
                                  isDebit
                                    ? "bg-red-50 text-red-700 border border-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30"
                                    : "bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30"
                                }`}
                              >
                                <span className="flex items-center gap-1 uppercase">
                                  {isDebit ? (
                                    <ArrowUpRight className="w-2.5 h-2.5" />
                                  ) : (
                                    <ArrowDownLeft className="w-2.5 h-2.5" />
                                  )}
                                  {tx.transactionType}
                                </span>
                              </Badge>
                            </TableCell>
                            <TableCell
                              className={`py-2.5 font-mono text-right font-bold tracking-tight text-xs ${
                                isDebit
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              {isDebit ? "-" : "+"}
                              {tx.amount.toLocaleString()}
                            </TableCell>
                            <TableCell
                              className="py-2.5 text-muted-foreground text-xs hidden sm:table-cell max-w-37.5 truncate"
                              title={tx.remark}
                            >
                              {tx.remark || "—"}
                            </TableCell>
                            <TableCell className="py-2.5 text-right font-mono text-[10px] text-muted-foreground">
                              {new Date(tx.createdAt).toLocaleDateString(
                                undefined,
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
