import * as fs from "node:fs";
import * as path from "node:path";
import type {
  Reporter,
  TestCase,
  TestModule,
  TestSpecification,
  Vitest,
} from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { appendJsonLine } from "./appendJsonLine.ts";
import { createModuleRow } from "./createModuleRow.ts";
import { createTestRow } from "./createTestRow.ts";
import { describeMachine } from "./describeMachine.ts";
import { describeUnits } from "./describeUnits.ts";
import { readFatalReports } from "./readFatalReports.ts";
import { readJsonLines } from "./readJsonLines.ts";
import { relativeFile } from "./relativeFile.ts";

/**
 * Record every test as passed, failed, skipped or not run, also when a worker
 * dies.
 *
 * Each verdict is appended to `units.jsonl` as it comes, after one line for
 * each selected file, so the record also survives the end of the whole run.
 * The verdict of a file stopped at its limit comes from the pool, so the
 * summary counts the lines of `units.jsonl`. The run's log opens with the
 * processor, by whose speed two runs compare. It closes with the summary and
 * with the diagnostic reports that dead workers left in the folder.
 *
 * @param folder The run's own output folder.
 * @param output The Actions step output file shared by the packages in this job.
 */
export function createUnitLedger(folder: string, output?: string): Reporter {
  const ledger: string = path.join(folder, "units.jsonl");
  const timing = path.join(folder, "timing.jsonl");
  let started: number | undefined;
  let log: (line: string) => void = () => {};
  function record(row: IUnitRow): void {
    appendJsonLine(ledger, row);
  }
  return {
    onInit(vitest: Vitest): void {
      log = (line: string): void => vitest.logger.log(line);
      fs.mkdirSync(folder, { recursive: true });
      started = performance.now();
      appendJsonLine(timing, { startedAt: Date.now() });
      log(describeMachine());
    },
    onTestRunStart(specifications: readonly TestSpecification[]): void {
      for (const { moduleId, project } of specifications)
        record({ file: relativeFile(project.config.root, moduleId), state: "not run" });
    },
    onTestModuleCollected(module: TestModule): void {
      const { unitAttempt } = module.meta() as { unitAttempt?: IUnitRow["reporter"] };
      appendJsonLine(path.join(folder, "cases.jsonl"), {
        file: relativeFile(module.project.config.root, module.moduleId),
        ...(unitAttempt && { reporter: unitAttempt }),
        cases: Array.from(module.children.allTests(), (test) => ({ id: test.id, test: test.fullName })),
      });
    },
    onTestCaseResult: (test: TestCase): void => record(createTestRow(test)),
    onTestModuleEnd: (module: TestModule): void => record(createModuleRow(module)),
    onTestRunEnd(modules, unhandled, reason): void {
      // Workers overlap. Measure the package once, even when its tests fail.
      if (started !== undefined) {
        const elapsedMs = performance.now() - started;
        appendJsonLine(timing, { elapsedMs });
        log(`Unit ${path.basename(folder)} | elapsed ${(elapsedMs / 1000).toFixed(3)} s`);
      }
      const rows: IUnitRow[] = readJsonLines<IUnitRow>(ledger);
      // A stopped worker can leave Vitest a result without its finish event.
      // Keep every streamed verdict even if the final module still says pending.
      const recorded: Map<string, Set<string>> = new Map();
      for (const { file, id, state } of rows) {
        if (id === undefined || state === "not run") continue;
        const ids: Set<string> | undefined = recorded.get(file);
        if (ids === undefined) recorded.set(file, new Set([id]));
        else ids.add(id);
      }
      for (const module of modules) {
        const file: string = relativeFile(module.project.config.root, module.moduleId);
        const ids: Set<string> | undefined = recorded.get(file);
        for (const test of module.children.allTests()) {
          if (ids?.has(test.id)) continue;
          const row: IUnitRow = createTestRow(test);
          record(row);
          rows.push(row);
        }
      }
      const { lines, recap } = describeUnits(rows);
      for (const line of lines) log(line);
      if (output) {
        const member = path.basename(folder);
        if (!/^[a-z0-9_-]+$/iu.test(member)) throw new Error("Invalid unit ledger package name.");
        fs.appendFileSync(output, `unit_${member}=${reason} | ${recap} | ${unhandled.length} unhandled errors\n`);
        if (unhandled.length) {
          // The start of a multi-package log can be truncated. Keep a sample
          // beside the final counts without putting raw newlines in step output.
          const issues: string[] = [];
          for (const line of lines) {
            if (line.startsWith("not run: ") || line.startsWith("not finished: ")) issues.push(line);
            if (issues.length === 2) break;
          }
          for (const error of unhandled.slice(0, 2))
            issues.push(`${error.name ?? "Error"}: ${error.message}`);
          const sample = issues.map((line) => line.length > 256 ? line.slice(0, 256) + "…" : line);
          fs.appendFileSync(output, `issues_${member}=${JSON.stringify(sample)}\n`);
        }
      }
      readFatalReports(folder, log);
    },
  };
}
