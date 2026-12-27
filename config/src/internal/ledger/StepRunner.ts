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
import { readLastStep } from "./readLastStep.ts";
import { relativeFile } from "./relativeFile.ts";
import { replaySteps } from "./replaySteps.ts";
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
 * its tests skipped, and completed tests report their own results again.
 */
export default class StepRunner extends TestRunner {
  private readonly folder: string = unitFolder(this.config.root)!;
  private stopped: ReadonlySet<string | undefined> = new Set();
  private replay?: ReturnType<typeof replaySteps>;

  override onCollectStart(file: RunnerTestFile): void {
    super.onCollectStart(file);
    const name: string = relativeFile(this.config.root, file.filepath);
    const stops = readJsonLines<IUnitStep>(path.join(this.folder, "stopped.jsonl"))
      .filter((step) => step.file === name);
    this.stopped = new Set(stops.map(({ id }) => id));
    this.replay = replaySteps(name, stops, readLastStep.all(path.join(this.folder, "steps.jsonl"), name));
    this.begin(file, { name: "loading" });
  }

  override async onBeforeRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onBeforeRunSuite(suite);
    this.beginHooks(suite);
    if (this.stopped.has(suite.id))
      suite.result = { state: "fail", errors: [createStopTestError()] };
  }

  override async onAfterRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onAfterRunSuite(suite);
    if (suite.suite !== undefined) this.beginHooks(suite.suite);
  }

  override async onBeforeRunTask(test: RunnerTestCase): Promise<void> {
    const name = nameTask(test);
    this.replay?.(test, name);
    await super.onBeforeRunTask(test);
    if (test.mode === "run" || test.mode === "queued") {
      const limitMs: number | undefined = finiteLimit(test.timeout);
      this.begin(test.file, {
        id: test.id,
        name,
        ...(limitMs === undefined ? {} : { limitMs }),
      });
    }
  }

  override onBeforeTryTask(
    ...props: Parameters<TestRunner["onBeforeTryTask"]>
  ): void {
    super.onBeforeTryTask(...props);
    if (this.stopped.has(props[0].id)) throw createStopError();
  }

  override onAfterRunTask(test: RunnerTestCase): void {
    super.onAfterRunTask(test);
    this.beginHooks(test.suite ?? test.file, this.stopped.has(test.id) ? undefined : replaySteps.finish(test, nameTask(test)));
  }

  private beginHooks(suite: RunnerTestSuite, finished?: IUnitStep["finished"]): void {
    const limitMs: number | undefined = readHookLimit(suite, this.config.hookTimeout);
    this.begin(suite.file, {
      id: suite.id,
      ...(finished && { finished }),
      ...(limitMs === undefined ? {} : { limitMs }),
      name: ["hooks", nameTask(suite)].filter((name: string): boolean => name !== "").join(" of "),
    });
  }

  private begin(file: RunnerTestFile, step: Pick<IUnitStep, "id" | "name" | "finished" | "limitMs">): void {
    appendJsonLine(path.join(this.folder, "steps.jsonl"), {
      file: relativeFile(this.config.root, file.filepath),
      ...step,
      at: now(),
    } satisfies IUnitStep);
  }
}

const CLEANUP_TIMEOUT_KEY: symbol = Symbol.for("VITEST_CLEANUP_TIMEOUT");
const AROUND_TIMEOUT_KEY: symbol = Symbol.for("VITEST_AROUND_TIMEOUT");

/** Return a declared timeout in milliseconds when it is finite and positive. */
function finiteLimit(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

/** Read the longest declared hook timeout on a suite, falling back to config. */
function readHookLimit(
  suite: RunnerTestSuite,
  defaultTimeout: unknown,
): number | undefined {
  let limit: number | undefined = finiteLimit(defaultTimeout);
  const hooks = TestRunner.getSuiteHooks(suite);
  if (hooks === undefined) return limit;
  for (const list of Object.values(hooks)) {
    if (!Array.isArray(list)) continue;
    for (const hook of list) {
      if (typeof hook !== "function") continue;
      const record = hook as unknown as Record<symbol, unknown>;
      for (const key of [CLEANUP_TIMEOUT_KEY, AROUND_TIMEOUT_KEY]) {
        const declared: number | undefined = finiteLimit(record[key]);
        if (declared !== undefined && (limit === undefined || declared > limit))
          limit = declared;
      }
    }
  }
  return limit;
}

const STOP_MESSAGE: string = "Stopped at the limit of a step, before it ended.";

/** The thrown error of a stopped test, which the ledger reads as `not finished`. */
function createStopError(): Error {
  return Object.assign(new Error(STOP_MESSAGE), { name: "TestTimeoutError" });
}

/** The serialized `TestError` of a stopped suite, which the ledger reads as `not finished`. */
function createStopTestError(): TestError {
  return { name: "TestTimeoutError", message: STOP_MESSAGE };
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
