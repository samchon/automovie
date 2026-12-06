import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePeriodicBSplineTurns } from "./preparePeriodicBSplineTurns";

describe("preparePeriodicBSplineTurns", () => {
  it("lays out cos and sin of 2 pi q k / N row by row", () => {
    const { cos, sin } = preparePeriodicBSplineTurns(4);
    assert.equal(cos.length, 16);
    // Row 1 turns a quarter per step.
    // + 0 folds the -0 that rounding a tiny negative sine gives.
    assert.deepEqual([...cos.subarray(4, 8)].map((v: number): number => Math.round(v) + 0), [1, 0, -1, 0]);
    assert.deepEqual([...sin.subarray(4, 8)].map((v: number): number => Math.round(v) + 0), [0, 1, 0, -1]);
    // Row 0 and column 0 never turn.
    for (let q: number = 0; q < 4; q++) {
      assert.equal(cos[q * 4], 1);
      assert.equal(sin[q * 4], 0);
      assert.equal(cos[q], 1);
    }
  });
});
