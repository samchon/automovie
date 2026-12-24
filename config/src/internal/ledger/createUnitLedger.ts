import * as fs from "node:fs";
import * as path from "node:path";
import type { Reporter, TestCase, TestModule, TestSpecification, Vitest } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { appendJsonLine } from "./appendJsonLine.ts";
import { createModuleRow } from "./createModuleRow.ts";
import { createTestRow } from "./createTestRow.ts";
import { describeFatalReport } from "./describeFatalReport.ts";
import { describeUnits } from "./describeUnits.ts";
import { readFatalReports } from "./readFatalReports.ts";
import { relativeFile } from "./relativeFile.ts";

/**
 * Record every test as passed, failed, skipped or not run, also when a worker
 * dies.
 *
 * Each verdict is appended to `units.jsonl` as it comes, after one line for
 * each selected file, so the record also survives the end of the whole run.
 * The run's log closes with the summary and with the diagnostic reports that
 * dead workers left in the folder.
 *
 * @param folder The run's own output folder.
 */
export function createUnitLedger(folder: string): Reporter {
  const rows: IUnitRow[] = [];
  let log: (line: string) => void = () => {};
  function record(row: IUnitRow): void {
    rows.push(row);
    appendJsonLine(path.join(folder, "units.jsonl"), row);
  }
  return {
    onInit(vitest: Vitest): void {
      log = (line: string): void => vitest.logger.log(line);
      fs.mkdirSync(folder, { recursive: true });
    },
    onTestRunStart(specifications: readonly TestSpecification[]): void {
      for (const { moduleId, project } of specifications)
        record({ file: relativeFile(project.config.root, moduleId), state: "not run" });
    },
    onTestCaseResult: (test: TestCase): void => record(createTestRow(test)),
    onTestModuleEnd: (module: TestModule): void => record(createModuleRow(module)),
    onTestRunEnd(modules: readonly TestModule[]): void {
      for (const module of modules)
        for (const test of module.children.allTests("pending")) record(createTestRow(test));
      for (const line of describeUnits(rows)) log(line);
      for (const report of readFatalReports(folder).values())
        for (const line of describeFatalReport(report)) log(line);
    },
  };
}
