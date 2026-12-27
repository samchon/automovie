import * as path from "node:path";
import {
  TestRunner,
  type RunnerTask,
  type RunnerTestCase,
  type RunnerTestFile,
  type RunnerTestSuite,
  type TestError,
} from "vitest";

import type { IUnitStep } from "./IUnitStep";
import { appendJsonLine } from "./appendJsonLine.ts";
import { readJsonLines } from "./readJsonLines.ts";
import { relativeFile } from "./relativeFile.ts";
import { unitFolder } from "./unitFolder.ts";

/** The clock before a test replaces it. */
const now: () => number = Date.now;

/**
 * Write each step of a test file as it begins, and fail the steps that were
 * stopped.
 *
 * The pool reads the open step from outside, since a loop that never gives back
 * control lets this process send nothing. It stops the process of a step that
 * reaches its limit and plays the file again. The stopped test then fails here
 * by its name without being called, a suite whose hooks were stopped fails with
 * its tests skipped, and all others are played.
 */
export default class StepRunner extends TestRunner {
  private readonly folder: string = unitFolder(this.config.root)!;
  private stopped: ReadonlySet<string | undefined> = new Set();

  override onCollectStart(file: RunnerTestFile): void {
    super.onCollectStart(file);
    const name: string = relativeFile(this.config.root, file.filepath);
    this.stopped = new Set(
      readJsonLines<IUnitStep>(path.join(this.folder, "stopped.jsonl"))
        .filter((step: IUnitStep): boolean => step.file === name)
        .map(({ id }: IUnitStep): string | undefined => id),
    );
    this.begin(file, { name: "loading" });
  }

  override async onBeforeRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onBeforeRunSuite(suite);
    this.beginHooks(suite);
    if (this.stopped.has(suite.id))
      suite.result = { state: "fail", errors: [createStopError()] };
  }

  override async onAfterRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onAfterRunSuite(suite);
    if (suite.suite !== undefined) this.beginHooks(suite.suite);
  }

  override async onBeforeRunTask(test: RunnerTestCase): Promise<void> {
    await super.onBeforeRunTask(test);
    if (test.mode === "run" || test.mode === "queued")
      this.begin(test.file, { id: test.id, name: nameTask(test) });
  }

  override onBeforeTryTask(
    ...props: Parameters<TestRunner["onBeforeTryTask"]>
  ): void {
    super.onBeforeTryTask(...props);
    if (this.stopped.has(props[0].id)) throw createStopError();
  }

  override onAfterRunTask(test: RunnerTestCase): void {
    super.onAfterRunTask(test);
    this.beginHooks(test.suite ?? test.file);
  }

  private beginHooks(suite: RunnerTestSuite): void {
    this.begin(suite.file, {
      id: suite.id,
      name: ["hooks", nameTask(suite)].filter((name: string): boolean => name !== "").join(
        " of ",
      ),
    });
  }

  private begin(
    file: RunnerTestFile,
    step: Pick<IUnitStep, "id" | "name">,
  ): void {
    appendJsonLine(path.join(this.folder, "steps.jsonl"), {
      file: relativeFile(this.config.root, file.filepath),
      ...step,
      at: now(),
    } satisfies IUnitStep);
  }
}

/** The error of a stopped step, which the ledger reads as `not finished`. */
function createStopError(): TestError {
  return Object.assign(
    new Error("Stopped at the limit of a step, before it ended."),
    { name: "TestTimeoutError" },
  );
}

/** Name a test or suite with the suites around it, and a file by nothing. */
function nameTask(task: RunnerTask): string {
  const names: string[] = [];
  for (
    let own: RunnerTask | undefined = task;
    own !== undefined && own !== own.file;
    own = own.suite
  )
    names.unshift(own.name);
  return names.join(" > ");
}
