import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { comparePlantCandidate } from "./comparePlantCandidate";

const score = (residual: number, continuity: number) => {
  let reads = 0;
  return {
    residual,
    continuity: (): number => {
      ++reads;
      return continuity;
    },
    reads: (): number => reads,
  };
};

describe("comparePlantCandidate", () => {
  test("orders different residual buckets without reading continuity", () => {
    const near = score(0.5e-7, 9);
    const far = score(3e-7, 0);
    assert.ok(comparePlantCandidate(near, far) < 0);
    assert.ok(comparePlantCandidate(far, near) > 0);
    assert.equal(near.reads() + far.reads(), 0);
  });

  test("breaks a shared bucket by continuity, then by residual", () => {
    assert.equal(comparePlantCandidate(score(1e-8, 0.25), score(2e-8, 1)), -0.75);
    const tie = comparePlantCandidate(score(3e-8, 1), score(1e-8, 1));
    assert.ok(Math.abs(tie - 2e-8) < 1e-23);
  });
});
