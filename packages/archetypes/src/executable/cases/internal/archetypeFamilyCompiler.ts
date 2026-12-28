import { AutoMovieCompilerModel } from "@automovie/compiler";
import { types } from "node:util";
import {
  afterAll,
  onTestFinished,
  type RunnerTestCase,
  type RunnerTestSuite,
  TestRunner,
} from "vitest";

/** Room of one suite, beyond which a long sweep gives up the models of earlier cases. */
const CAPACITY: number = 64 * 1024 * 1024;

let model: AutoMovieCompilerModel | undefined;
let owner: unknown;
let fileHooked: boolean = false;
let lastHookedTest: RunnerTestCase | undefined;

function release(): void {
  model?.close();
  model = undefined;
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

/**
 * Vitest shares this module across serial files under `isolate: false`.
 * Reuse one bounded compiler session across all tests in a file instead of
 * tearing it down after every test row, release any prior file's session on
 * file change or new-file collection, and close cleanly at file teardown.
 */
export const archetypeFamilyCompiler = {
  get model(): AutoMovieCompilerModel {
    const currentTest: RunnerTestCase | undefined = TestRunner.getCurrentTest();
    const currentFile = currentTest?.file;
    if (model) {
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
    if (!model) {
      if (!currentTest) {
        afterAll(release);
        fileHooked = true;
      }
      owner = currentFile;
      model = new AutoMovieCompilerModel({ capacity: CAPACITY, brands: types });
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
    return model;
  },
  close: release,
};
