import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sumSweepVolume } from "./sumSweepVolume";

describe("sumSweepVolume", () => {
  test("scales area by the square and first moments by the cube of the scale", () => {
    // 2^2 * 2 * 7 + 2^3 * (3 * 11 + 5 * 13) = 56 + 784
    assert.equal(
      sumSweepVolume(
        Float64Array.from([2, 3, 5]),
        Float64Array.from([2]),
        Float64Array.from([7, 11, 13]),
      ),
      840,
    );
  });

  test("adds the steps", () => {
    // A unit prism step of area 1 and unit advance, twice.
    assert.equal(
      sumSweepVolume(
        Float64Array.from([1, 0, 0, 1, 0, 0]),
        Float64Array.from([1, 1]),
        Float64Array.from([1, 0, 0, 1, 0, 0]),
      ),
      2,
    );
  });
});
