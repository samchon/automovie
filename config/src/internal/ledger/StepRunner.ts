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
  private attempt = 1;
  private stopped: ReadonlySet<string> = new Set();
  private readonly open = new WeakMap<RunnerTask, IUnitStep>();
  private replay?: ReturnType<typeof replaySteps>;

  override onCollectStart(file: RunnerTestFile): void {
    super.onCollectStart(file);
    const name: string = relativeFile(this.config.root, file.filepath);
    const stops = readJsonLines<IUnitStep>(path.join(this.folder, "stopped.jsonl"))
      .filter((step) => step.file === name);
    this.attempt = stops.length + 1;
    Object.assign(file.meta, { unitAttempt: { attempt: this.attempt, worker: process.pid } });
    const names = new Set<string>();
    for (const stop of stops)
      if (stop.id !== undefined) names.add(JSON.stringify([stop.id, stop.name]));
    this.stopped = names;
    this.replay = replaySteps(name, stops, readLastStep.all(path.join(this.folder, "steps.jsonl"), name));
    this.begin(file, { name: "loading", phase: "loading" });
  }

  override async onBeforeRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onBeforeRunSuite(suite);
    const step = this.beginHooks(suite);
    if (this.stopped.size && this.stopped.has(JSON.stringify([suite.id, step.name])))
      suite.result = { state: "fail", errors: [createStopTestError(step.name)] };
  }

  override async onAfterRunSuite(suite: RunnerTestSuite): Promise<void> {
    await super.onAfterRunSuite(suite);
    if (suite.suite !== undefined) this.beginHooks(suite.suite);
  }

  override async onBeforeRunTask(test: RunnerTestCase): Promise<void> {
    const name = nameTask(test);
    const restored = this.replay?.(test, name);
    // Restoration installs the earlier metadata. Label the new emission
    // after that transfer without changing the original result or duration.
    Object.assign(test.meta, { unitAttempt: { attempt: this.attempt, worker: process.pid } });
    await super.onBeforeRunTask(test);
    if (restored) this.begin(test.file, { id: test.id, name, phase: "restored" });
    else if (test.mode === "run" || test.mode === "queued") {
      const limitMs: number | undefined = finiteLimit(test.timeout);
      this.open.set(test, this.begin(test.file, {
        id: test.id,
        name,
        phase: this.stopped.size && this.stopped.has(JSON.stringify([test.id, name])) ? "stopped" : "test",
        ...(limitMs === undefined ? {} : { limitMs }),
      }));
    }
  }

  override onBeforeTryTask(
    ...props: Parameters<TestRunner["onBeforeTryTask"]>
  ): void {
    super.onBeforeTryTask(...props);
    const step = this.open.get(props[0]);
    if (step?.phase === "stopped") {
      const failure = createStopTestError(step.name);
      throw Object.assign(new Error(failure.message), { name: failure.name });
    }
  }

  /** Vitest calls this after beforeEach, once per actual callback, including retries. */
  async runTask(test: RunnerTestCase): Promise<void> {
    const callback = TestRunner.getTestFn(test);
    if (!callback) throw new Error("Missing test callback for " + test.id);
    const step = this.open.get(test)!;
    appendJsonLine(path.join(this.folder, "steps.jsonl"), {
      ...step, phase: "body", enteredAt: now(),
    } satisfies IUnitStep);
    await callback();
  }

  override onAfterRunTask(test: RunnerTestCase): void {
    super.onAfterRunTask(test);
    const step = this.open.get(test);
    this.open.delete(test);
    this.beginHooks(test.suite ?? test.file, step?.phase === "test" ? replaySteps.finish(test, step.name) : undefined);
  }

  private beginHooks(suite: RunnerTestSuite, finished?: IUnitStep["finished"]): IUnitStep {
    const limitMs: number | undefined = readHookLimit(suite, this.config.hookTimeout);
    return this.begin(suite.file, {
      id: suite.id,
      phase: "hooks",
      ...(finished && { finished }),
      ...(limitMs === undefined ? {} : { limitMs }),
      name: ["hooks", nameTask(suite)].filter((name: string): boolean => name !== "").join(" of "),
    });
  }

  private begin(file: RunnerTestFile, step: Pick<IUnitStep, "id" | "name" | "phase" | "finished" | "limitMs">): IUnitStep {
    const record: IUnitStep = {
      file: relativeFile(this.config.root, file.filepath),
      ...step,
      worker: process.pid,
      attempt: this.attempt,
      at: now(),
    };
    appendJsonLine(path.join(this.folder, "steps.jsonl"), record);
    return record;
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

/** Keep the original step name with the timeout even when the file is played again. */
function createStopTestError(step: string): TestError {
  return { name: "TestTimeoutError", message: `Stopped at the limit of "${step}", before it ended.` };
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
