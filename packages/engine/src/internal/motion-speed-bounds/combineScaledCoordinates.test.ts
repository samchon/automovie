import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { combineScaledCoordinates } from "./combineScaledCoordinates";

describe("combineScaledCoordinates", () => {
  it("adds the scaled second vector componentwise and keeps the first unchanged", () => {
    const a: number[] = [1, 2, 3];
    assert.deepEqual(combineScaledCoordinates(a, [4, -2, 0.5], 0.5), [3, 1, 3.25]);
    assert.deepEqual(a, [1, 2, 3]);
    assert.deepEqual(combineScaledCoordinates([1], [1], -1), [0]);
  });
});
