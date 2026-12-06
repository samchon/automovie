import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleOn } from "./solidCycleOn";

describe("solidCycleOn", () => {
  const curve = (v: number): number => 2 * v;
  test("holds only when both stored vertices lie exactly on the curve", () => {
    assert.equal(solidCycleOn(curve, [2, 1], [4, 2]), true);
    assert.equal(solidCycleOn(curve, [2, 1], [4.5, 2]), false);
    assert.equal(solidCycleOn(curve, [2 + Number.EPSILON * 2, 1], [4, 2]), false);
  });
});
