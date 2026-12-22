import * as fs from "node:fs";
import * as path from "node:path";
import type { Reporter, TestCase, TestModule, TestSpecification, Vitest } from "vitest/node";

import type { IFatalReport } from "./IFatalReport";
import type { IHeapUse } from "./IHeapUse";
import type { IUnitRow } from "./IUnitRow";
import { describeFatalReport } from "./describeFatalReport";
import { describeUnits } from "./describeUnits";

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
    fs.appendFileSync(path.join(folder, "units.jsonl"), `${JSON.stringify(row)}\n`);
  }
  return {
    onInit(vitest: Vitest): void {
      log = (line: string): void => vitest.logger.log(line);
      fs.mkdirSync(folder, { recursive: true });
    },
    onTestRunStart(specifications: readonly TestSpecification[]): void {
      for (const { moduleId, project } of specifications)
        record({ file: relative(project.config.root, moduleId), state: "not run" });
    },
    onTestCaseResult: (test: TestCase): void => record(testRow(test)),
    onTestModuleEnd: (module: TestModule): void => record(moduleRow(module)),
    onTestRunEnd(modules: readonly TestModule[]): void {
      for (const module of modules)
        for (const test of module.children.allTests("pending")) record(testRow(test));
      for (const line of describeUnits(rows)) log(line);
      for (const name of fs.readdirSync(folder))
        if (/^report\..*\.json$/u.test(name)) {
          const report: IFatalReport = JSON.parse(fs.readFileSync(path.join(folder, name), "utf8"));
          for (const line of describeFatalReport(report)) log(line);
        }
    },
  };
}

function testRow(test: TestCase): IUnitRow {
  const ms: number | undefined = test.diagnostic()?.duration;
  return {
    file: relative(test.project.config.root, test.module.moduleId),
    test: test.fullName,
    state: verdict(test.result().state),
    ...(ms === undefined ? {} : { ms }),
    ...heapOf(test.meta()),
  };
}

function moduleRow(module: TestModule): IUnitRow {
  return {
    file: relative(module.project.config.root, module.moduleId),
    state: verdict(module.state()),
    ms: module.diagnostic().duration,
    ...heapOf(module.meta()),
  };
}

function verdict(state: ReturnType<TestModule["state"]>): IUnitRow["state"] {
  return state === "pending" || state === "queued" ? "not run" : state;
}

/** The use that `setupHeapUse` left, absent when the worker died. */
function heapOf(meta: object): { heap?: IHeapUse } {
  const { heap }: { heap?: IHeapUse } = meta;
  return heap === undefined ? {} : { heap };
}

function relative(root: string, file: string): string {
  return path.relative(root, file).replaceAll("\\", "/");
}
