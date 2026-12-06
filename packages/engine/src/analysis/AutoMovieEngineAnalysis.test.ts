import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineAnalysis } from "../index";

test("analysisTargetMet meets an at-least target at or above it and an at-most target at or below it", (): void => {
  assert.deepEqual(
    [
      AutoMovieEngineAnalysis.analysisTargetMet(300, 300, "at-least"),
      AutoMovieEngineAnalysis.analysisTargetMet(299, 300, "at-least"),
    ],
    [true, false],
    "at least",
  );
  assert.deepEqual(
    [
      AutoMovieEngineAnalysis.analysisTargetMet(0.6, 0.6, "at-most"),
      AutoMovieEngineAnalysis.analysisTargetMet(0.61, 0.6, "at-most"),
    ],
    [true, false],
    "at most",
  );
});
