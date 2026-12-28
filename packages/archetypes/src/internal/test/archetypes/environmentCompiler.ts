import { AutoMovieCompiler } from "@automovie/compiler";
import { types } from "node:util";
import {
  afterAll,
  onTestFinished,
  type RunnerTestCase,
  type RunnerTestSuite,
  TestRunner,
} from "vitest";

/** Bounded cache per suite so long environment suites evict old answers instead of bloating V8 heap. */
const CAPACITY: number = 64 * 1024 * 1024;

let session: AutoMovieCompiler | undefined;
let owner: unknown;
let fileHooked: boolean = false;
let lastHookedTest: RunnerTestCase | undefined;

function release(): void {
  session?.close();
  session = undefined;
  owner = undefined;
  fileHooked = false;
  lastHookedTest = undefined;
}

function hasPendingTest(
  suite: RunnerTestSuite,
  finished: RunnerTestCase,
): boolean {
  for (const task of suite.tasks) {
    if (task.mode === "skip" || task.mode === "todo") continue;
    if (task.type === "suite") {
      if (hasPendingTest(task, finished)) return true;
    } else if (task !== finished && task.result === undefined) {
      return true;
    }
  }
  return false;
}

function active(): AutoMovieCompiler {
  const currentTest: RunnerTestCase | undefined = TestRunner.getCurrentTest();
  const currentFile = currentTest?.file;
  if (session) {
    if (!currentTest) {
      if (owner !== undefined) release();
    } else if (
      currentFile !== undefined &&
      owner !== undefined &&
      currentFile !== owner
    ) {
      release();
    }
  }
  if (!session) {
    if (!currentTest) {
      afterAll(release);
      fileHooked = true;
    }
    owner = currentFile;
    session = new AutoMovieCompiler({ capacity: CAPACITY, brands: types });
  } else if (owner === undefined && currentFile !== undefined) {
    owner = currentFile;
  }
  if (
    !fileHooked &&
    currentTest &&
    currentFile &&
    lastHookedTest !== currentTest
  ) {
    lastHookedTest = currentTest;
    onTestFinished((): void => {
      if (!hasPendingTest(currentFile, currentTest)) release();
    });
  }
  return session;
}

/** Keep one-shot environment publications live for the suite's dependent reads. */
export const environmentCompiler: Pick<
  AutoMovieCompiler,
  "environment" | "model"
> & { close(): void } = {
  get environment(): AutoMovieCompiler["environment"] {
    return active().environment;
  },
  get model(): AutoMovieCompiler["model"] {
    return active().model;
  },
  close: release,
};
