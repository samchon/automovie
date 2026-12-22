import * as path from "node:path";
import {
  type RunnerTask,
  type RunnerTestCase,
  type RunnerTestFile,
  type RunnerTestSuite,
  type SerializedConfig,
  TestRunner,
} from "vitest";

import type { ICaseStep } from "./ICaseStep";
import type { IUnitRow } from "./IUnitRow";
import { JsonLines } from "./JsonLines";
import { caseLedger } from "./caseLedger";
import { heapOf } from "./heapOf";
import { monotonicMs } from "./monotonicMs";
import { relativeFile } from "./relativeFile";

/*
 * Record, from inside the worker, each step before it begins and each verdict
 * as it comes. Vitest's own messages wait for the worker's event loop, which a
 * synchronous case holds, so they are lost when the worker dies.
 *
 * A test that already has a verdict was run by an earlier worker of the same
 * run and is passed over.
 */
export default class CaseRunner extends TestRunner {
  private readonly folder: string;
  private readonly rows: IUnitRow[];

  constructor(config: SerializedConfig) {
    super(config);
    this.folder = caseLedger(config.root);
    this.rows = JsonLines.read<IUnitRow>(path.join(this.folder, "units.jsonl"));
  }

  override onCollectStart(file: RunnerTestFile): void {
    super.onCollectStart(file);
    this.begin(file);
  }

  onCollected(files: RunnerTestFile[]): void {
    for (const test of files.flatMap(listTests))
      if (selected(test) && this.verdict(test) === undefined)
        this.record({ ...this.name(test), state: "not run" });
  }

  override async onBeforeRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onBeforeRunSuite(suite);
    this.begin(suite.file);
  }

  override async onBeforeRunTask(test: RunnerTask): Promise<void> {
    if (test.type === "test" && selected(test)) {
      if (this.verdict(test) === "not run") this.begin(test.file, test);
      else test.mode = "skip";
    }
    await super.onBeforeRunTask(test);
  }

  override onAfterRunTask(test: RunnerTask): void {
    super.onAfterRunTask(test);
    if (test.type !== "test") return;
    this.record({ ...this.name(test), ...outcome(test) });
    this.begin(test.file);
  }

  override onAfterRunFiles(files: RunnerTestFile[]): void {
    super.onAfterRunFiles(files);
    for (const file of files) {
      // Vitest reports no end of a test that skipped itself while it ran.
      for (const test of listTests(file))
        if (test.result?.state === "skip" && test.result.attempts?.length)
          this.record({ ...this.name(test), state: "skipped" });
      const name: string = relativeFile(this.config.root, file.filepath);
      const failed: boolean = this.rows.some((row) => row.file === name && row.state === "failed");
      this.record({ file: name, ...outcome(file), ...(failed ? { state: "failed" } : {}) });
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
    JsonLines.append(path.join(this.folder, "steps.jsonl"), step);
  }

  private record(row: IUnitRow): void {
    this.rows.push(row);
    JsonLines.append(path.join(this.folder, "units.jsonl"), row);
  }

  private verdict(test: RunnerTestCase): IUnitRow["state"] | undefined {
    const { file, id } = this.name(test);
    return this.rows.filter((row) => row.file === file && row.id === id).at(-1)?.state;
  }

  private name(test: RunnerTestCase): Pick<IUnitRow, "file" | "id" | "test"> {
    return {
      file: relativeFile(this.config.root, test.file.filepath),
      id: test.id,
      test: test.fullTestName,
    };
  }
}

/** Every test of a suite, nested ones included. */
function listTests(suite: RunnerTestSuite): RunnerTestCase[] {
  return suite.tasks.flatMap((task): RunnerTestCase[] =>
    task.type === "test" ? [task] : listTests(task),
  );
}

/** Whether the run's name filter and the test's own mode let it run. */
function selected(test: RunnerTestCase): boolean {
  return test.mode !== "skip" && test.mode !== "todo";
}

/** The verdict of an ended task, with the reason of a failure. */
function outcome({ result, meta }: RunnerTask): Pick<IUnitRow, "state" | "ms" | "reason" | "heap"> {
  const state: IUnitRow["state"] =
    result?.state === "pass" ? "passed"
    : result?.state === "fail" ? "failed"
    : result?.state === "skip" || result?.state === "todo" ? "skipped"
    : "not run";
  return {
    state,
    ...(result?.duration === undefined ? {} : { ms: result.duration }),
    ...(result?.errors?.length
      ? { reason: result.errors.map(({ stack, message }) => stack ?? message).join("\n") }
      : {}),
    ...heapOf(meta),
  };
}
