import { type ChildProcess, spawn } from "node:child_process";
import { createRequire } from "node:module";
import * as path from "node:path";

import type { ICaseStep } from "./ICaseStep.ts";
import type { IUnitRow } from "./IUnitRow.ts";
import { JsonLines } from "./JsonLines.ts";
import { caseLedger } from "./caseLedger.ts";
import { describeCase } from "./describeCase.ts";
import { describeFatalReport } from "./describeFatalReport.ts";
import { describeUnits } from "./describeUnits.ts";
import { isOpenCase } from "./isOpenCase.ts";
import { monotonicMs } from "./monotonicMs.ts";
import { readFatalReports } from "./readFatalReports.ts";
import { settleCases } from "./settleCases.ts";

/**
 * Play a package's case suites so that no case can hide another.
 *
 * Vitest runs the cases in one worker. A case that outlasts its own time limit
 * is stopped from here, since a synchronous case lets no timer of the worker
 * fire. A stopped case and one whose worker died fail by name, are never
 * repeated, and a new worker plays the cases that are left. Every verdict is
 * printed when it comes.
 *
 * @param root The package's folder.
 * @param args Vitest's own arguments, such as `-t <name>` or `--shard=1/4`.
 * @returns Whether every selected case passed or was skipped.
 */
export async function runCases(
  root: string,
  args: readonly string[],
  print: (line: string) => void,
): Promise<boolean> {
  const folder: string = caseLedger(root);
  const ledger: string = path.join(folder, "units.jsonl");
  const readRows = (): IUnitRow[] => JsonLines.read<IUnitRow>(ledger);
  const readStep = (): ICaseStep | undefined =>
    JsonLines.read<ICaseStep>(path.join(folder, "steps.jsonl")).at(-1);
  if (readRows().length !== 0) throw new Error(`${folder} holds the cases of another run.`);

  let printed: number = 0;
  function follow(): IUnitRow[] {
    const rows: IUnitRow[] = readRows();
    for (const row of rows.slice(printed))
      if (row.state !== "not run") print(describeCase(row));
    printed = rows.length;
    return rows;
  }

  let clean: boolean = true;
  const reported: Set<string> = new Set();
  while (true) {
    const before: number = readRows().length;
    const stopped: ICaseStep[] = [];
    const code: number | null = await play(root, args, (): void => {
      // The step is read first, so a verdict that comes meanwhile closes it.
      const step: ICaseStep | undefined = readStep();
      const rows: IUnitRow[] = follow();
      if (step === undefined || stopped.length !== 0 || !isOpenCase(rows, step)) return;
      if (monotonicMs() - step.startedMs >= step.limitMs && kill(step.pid)) stopped.push(step);
    });
    clean &&= code === 0;

    const step: ICaseStep | undefined = readStep();
    const reason: string = stopped.length === 0
      ? "The worker ended before the case did."
      : `Stopped after its limit of ${stopped[0]!.limitMs} ms.`;
    // Without this verdict the next worker would meet the same case again.
    for (const row of code === 0 ? [] : settleCases(readRows(), step, reason))
      JsonLines.append(ledger, row);
    const rows: IUnitRow[] = follow();
    if (rows.length === 0) break;
    for (const [name, report] of readFatalReports(folder)) {
      if (reported.has(name)) continue;
      reported.add(name);
      for (const line of describeFatalReport(report)) print(line);
    }
    // A round that added nothing would only repeat itself.
    if (rows.length === before || !hasFileLeft(rows)) break;
  }
  const rows: IUnitRow[] = readRows();
  for (const line of describeUnits(rows)) print(line);
  return clean && !hasFileLeft(rows);
}

/** Run Vitest once in its own process, looking after it every second. */
function play(
  root: string,
  args: readonly string[],
  watch: () => void,
): Promise<number | null> {
  const vitest: string = path.join(
    path.dirname(createRequire(path.join(root, "package.json")).resolve("vitest/package.json")),
    "vitest.mjs",
  );
  return new Promise((resolve, reject): void => {
    const child: ChildProcess = spawn(
      process.execPath,
      [vitest, "run", "--config", "vitest.cases.config.ts", ...args],
      { cwd: root, stdio: "inherit" },
    );
    const timer: NodeJS.Timeout = setInterval(watch, 1000);
    child.once("error", (error: Error): void => {
      clearInterval(timer);
      reject(error);
    });
    child.once("close", (code: number | null): void => {
      clearInterval(timer);
      resolve(code);
    });
  });
}

/** Stop a worker, which may have ended on its own a moment before. */
function kill(pid: number): boolean {
  try {
    return process.kill(pid, "SIGKILL");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ESRCH") return false;
    throw error;
  }
}

/** Whether a selected file has no verdict yet. */
function hasFileLeft(rows: readonly IUnitRow[]): boolean {
  const files: Map<string, IUnitRow["state"]> = new Map(
    rows
      .filter(({ id }) => id === undefined)
      .map(({ file, state }): [string, IUnitRow["state"]] => [file, state]),
  );
  return [...files.values()].includes("not run");
}
