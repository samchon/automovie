import * as path from "node:path";

import type { ICaseStep } from "./ICaseStep";
import type { IUnitRow } from "./IUnitRow";
import { appendJsonLine } from "./appendJsonLine.ts";
import { caseLedger } from "./caseLedger.ts";
import { describeCase } from "./describeCase.ts";
import { describeFatalReport } from "./describeFatalReport.ts";
import { describeUnits } from "./describeUnits.ts";
import { hasFileLeft } from "./hasFileLeft.ts";
import { isOpenCase } from "./isOpenCase.ts";
import { killWorker } from "./killWorker.ts";
import { monotonicMs } from "./monotonicMs.ts";
import { readFatalReports } from "./readFatalReports.ts";
import { readJsonLines } from "./readJsonLines.ts";
import { runVitest } from "./runVitest.ts";
import { settleCases } from "./settleCases.ts";

/**
 * Play a package's case suites so that no case can hide another.
 *
 * Vitest runs the cases in one worker. A case that outlasts its own time limit
 * is stopped from here, since a synchronous case lets no timer of the worker
 * fire. A stopped case is reported as not finished and one whose worker died as
 * failed. Neither is ever repeated, and a new worker plays the cases that are left. Every verdict is
 * printed when it comes.
 *
 * @param root The package's folder.
 * @param args Vitest's own arguments, such as `-t <name>` or `--shard=1/4`.
 * @param print Receives each verdict and the closing summary, line by line.
 * @returns Whether every selected case passed or was skipped.
 */
export async function runCases(
  root: string,
  args: readonly string[],
  print: (line: string) => void,
): Promise<boolean> {
  const folder: string = caseLedger(root);
  const ledger: string = path.join(folder, "units.jsonl");
  function readRows(): IUnitRow[] {
    return readJsonLines<IUnitRow>(ledger);
  }
  function readStep(): ICaseStep | undefined {
    return readJsonLines<ICaseStep>(path.join(folder, "steps.jsonl")).at(-1);
  }
  if (readRows().length !== 0)
    throw new Error(`${folder} holds the cases of another run.`);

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
    const code: number | null = await runVitest(root, args, (): void => {
      // The step is read first, so a verdict that comes meanwhile closes it.
      const step: ICaseStep | undefined = readStep();
      const rows: IUnitRow[] = follow();
      if (step === undefined || stopped.length !== 0 || !isOpenCase(rows, step))
        return;
      if (
        monotonicMs() - step.startedMs >= step.limitMs && killWorker(step.pid)
      )
        stopped.push(step);
    });
    clean &&= code === 0;

    const step: ICaseStep | undefined = readStep();
    const reason: string = stopped.length === 0
      ? "The worker ended before the case did."
      : `Stopped after its limit of ${stopped[0]!.limitMs} ms.`;
    // Without this verdict the next worker would meet the same case again.
    for (
      const row of
      code === 0 ? [] : settleCases(readRows(), step, reason, stopped.length === 0 ? "failed" : "not finished")
    )
      appendJsonLine(ledger, row);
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
