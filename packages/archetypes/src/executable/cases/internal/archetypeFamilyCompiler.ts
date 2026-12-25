import { AutoMovieCompilerModel } from "@automovie/compiler";
import { afterAll, TestRunner } from "vitest";

/** Bounded cache per suite so long sweeps evict old models via SIEVE instead of bloating V8 heap. */
const CAPACITY: number = 64 * 1024 * 1024;

let model: AutoMovieCompilerModel | undefined;
let owner: unknown;

function release(): void {
  model?.close();
  model = undefined;
  owner = undefined;
}

/**
 * Vitest shares this module across serial files under `isolate: false`.
 * Reuse one bounded compiler session across all tests in a file instead of
 * tearing it down after every test row, and close it whenever the test file
 * changes (or via `afterAll` when opened during suite collection).
 */
export const archetypeFamilyCompiler = {
  get model(): AutoMovieCompilerModel {
    const currentTest = TestRunner.getCurrentTest();
    const currentFile: unknown = currentTest?.file;
    if (
      model &&
      currentFile !== undefined &&
      owner !== undefined &&
      currentFile !== owner
    )
      release();
    if (!model) {
      if (!currentTest) afterAll(release);
      owner = currentFile;
      model = new AutoMovieCompilerModel({ capacity: CAPACITY });
    } else if (owner === undefined && currentFile !== undefined) {
      owner = currentFile;
    }
    return model;
  },
  close: release,
};
