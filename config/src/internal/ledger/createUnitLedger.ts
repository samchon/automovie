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
import { checkIntegrations } from "./checkIntegrations.ts";
import { createModuleRow } from "./createModuleRow.ts";
import { createTestRow } from "./createTestRow.ts";
import { describeFatalReport } from "./describeFatalReport.ts";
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
 * summary counts the lines of `units.jsonl`. The run's log closes with it and
 * with the diagnostic reports that dead workers left in the folder.
 *
 * @param folder The run's own output folder.
 */
export function createUnitLedger(folder: string, integrations: readonly string[] = []): Reporter {
  const ledger: string = path.join(folder, "units.jsonl");
  const required: Map<string, readonly string[]> = new Map();
  let log: (line: string) => void = () => {};
  function record(row: IUnitRow): void {
    appendJsonLine(ledger, row);
  }
  return {
    onInit(vitest: Vitest): void {
      log = (line: string): void => vitest.logger.log(line);
      fs.mkdirSync(folder, { recursive: true });
    },
    onTestRunStart(specifications: readonly TestSpecification[]): void {
      for (const file of integrations) required.set(file, []);
      for (const { moduleId, project } of specifications)
        record({ file: relativeFile(project.config.root, moduleId), state: "not run" });
    },
    onTestModuleCollected(module: TestModule): void {
      if (required.size === 0) return;
      const file: string = relativeFile(module.project.config.root, module.moduleId);
      if (required.has(file))
        required.set(file, Array.from(module.children.allTests(), (test: TestCase): string => test.id));
    },
    onTestCaseResult: (test: TestCase): void => record(createTestRow(test)),
    onTestModuleEnd: (module: TestModule): void => record(createModuleRow(module)),
    onTestRunEnd(modules: readonly TestModule[]): void {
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
      for (const line of describeUnits(rows)) log(line);
      for (const report of readFatalReports(folder).values())
        for (const line of describeFatalReport(report)) log(line);
      if (required.size > 0) checkIntegrations(required, rows, log);
    },
  };
}
