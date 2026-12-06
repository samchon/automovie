import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPlantCandidateScore } from "./IPlantCandidateScore";
import { prepareCanFinish } from "./prepareCanFinish";

function score(residual: number, continuity: number): { best: IPlantCandidateScore; reads: () => number } {
  let reads = 0;
  return {
    best: {
      residual,
      continuity: (): number => {
        ++reads;
        return continuity;
      },
    },
    reads: () => reads,
  };
}

describe("prepareCanFinish", () => {
  // The plant residual tolerance is 1e-7 m: the first bucket is exact.
  test("finishes a fresh plant on an exact pin alone", () => {
    const finish = prepareCanFinish(false);
    const exact = score(0.5e-7, 1);
    assert.equal(finish(exact.best), true);
    assert.equal(exact.reads(), 0);
    assert.equal(finish(score(1e-7, 0).best), false);
  });

  test("finishes a continued plant only when it is also continuous", () => {
    const finish = prepareCanFinish(true);
    assert.equal(finish(score(0, 1e-12).best), true);
    assert.equal(finish(score(0, 2e-12).best), false);
    // A missed pin never reads continuity.
    const missed = score(2e-7, 0);
    assert.equal(finish(missed.best), false);
    assert.equal(missed.reads(), 0);
  });
});
