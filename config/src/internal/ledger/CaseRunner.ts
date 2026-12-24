import * as path from "node:path";
import {
  TestRunner,
  type RunnerTask,
  type RunnerTestCase,
  type RunnerTestFile,
  type RunnerTestSuite,
  type SerializedConfig,
} from "vitest";

import type { ICaseStep } from "./ICaseStep";
import type { IUnitRow } from "./IUnitRow";
import { appendJsonLine } from "./appendJsonLine.ts";
import { caseLedger } from "./caseLedger.ts";
import { isSelectedTest } from "./isSelectedTest.ts";
import { listRunnerTests } from "./listRunnerTests.ts";
import { monotonicMs } from "./monotonicMs.ts";
import { readJsonLines } from "./readJsonLines.ts";
import { readTaskOutcome } from "./readTaskOutcome.ts";
import { relativeFile } from "./relativeFile.ts";

/**
 * Record, from inside the worker, each step before it begins and each verdict
 * as it comes. Vitest's own messages wait for the worker's event loop, which a
 * synchronous case holds, so they are lost when the worker dies.
 *
 * A test that already has a verdict was run by an earlier worker of the same
 * run and is passed over. Vitest takes a runner only as a class.
 */
export default class CaseRunner extends TestRunner {
  private readonly folder: string;
  private readonly rows: IUnitRow[];

  constructor(config: SerializedConfig) {
    super(config);
    this.folder = caseLedger(config.root);
    this.rows = readJsonLines<IUnitRow>(path.join(this.folder, "units.jsonl"));
  }

  override onCollectStart(file: RunnerTestFile): void {
    super.onCollectStart(file);
    this.begin(file);
  }

  onCollected(files: RunnerTestFile[]): void {
    for (const test of files.flatMap(listRunnerTests))
      if (isSelectedTest(test) && this.verdict(test) === undefined)
        this.record({ ...this.name(test), state: "not run" });
  }

  override async onBeforeRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onBeforeRunSuite(suite);
    this.begin(suite.file);
  }

  override async onBeforeRunTask(test: RunnerTask): Promise<void> {
    if (test.type === "test" && isSelectedTest(test)) {
      if (this.verdict(test) === "not run") this.begin(test.file, test);
      else test.mode = "skip";
    }
    await super.onBeforeRunTask(test);
  }

  override onAfterRunTask(test: RunnerTask): void {
    super.onAfterRunTask(test);
    if (test.type !== "test") return;
    this.record({ ...this.name(test), ...readTaskOutcome(test) });
    this.begin(test.file);
  }

  override onAfterRunFiles(files: RunnerTestFile[]): void {
    super.onAfterRunFiles(files);
    for (const file of files) {
      // Vitest reports no end of a test that skipped itself while it ran.
      for (const test of listRunnerTests(file))
        if (test.result?.state === "skip" && test.result.attempts?.length)
          this.record({ ...this.name(test), state: "skipped" });
      const name: string = relativeFile(this.config.root, file.filepath);
      const failed: boolean = this.rows.some(
        (row: IUnitRow): boolean => row.file === name && (row.state === "failed" || row.state === "not finished"),
      );
      this.record({
        file: name,
        ...readTaskOutcome(file),
        ...(failed ? { state: "failed" } : {}),
      });
    }
  }

  /** Name the work that begins now and the time it may take. */
  private begin(file: RunnerTestFile, test?: RunnerTestCase): void {
    const step: ICaseStep = {
      file: relativeFile(this.config.root, file.filepath),
      ...(test && { id: test.id, test: test.fullTestName }),
      limitMs: test?.timeout ?? this.config.testTimeout,
      startedMs: monotonicMs(),
      pid: process.pid,
    };
    appendJsonLine(path.join(this.folder, "steps.jsonl"), step);
  }

  private record(row: IUnitRow): void {
    this.rows.push(row);
    appendJsonLine(path.join(this.folder, "units.jsonl"), row);
  }

  private verdict(test: RunnerTestCase): IUnitRow["state"] | undefined {
    const { file, id }: Pick<IUnitRow, "file" | "id"> = this.name(test);
    return this.rows.filter((row: IUnitRow): boolean => row.file === file && row.id === id).at(
      -1,
    )?.state;
  }

  private name(test: RunnerTestCase): Pick<IUnitRow, "file" | "id" | "test"> {
    return {
      file: relativeFile(this.config.root, test.file.filepath),
      id: test.id,
      test: test.fullTestName,
    };
  }
}
