import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvePchipSlopes } from "./resolvePchipSlopes";

describe("resolvePchipSlopes", () => {
  test("uses the common secant for one interval", () => {
    assert.deepEqual(resolvePchipSlopes([2], [3]), [3, 3]);
  });

  test("reproduces a line", () => {
    assert.deepEqual(resolvePchipSlopes([1, 1], [1, 1]), [1, 1, 1]);
  });

  test("weights the interior harmonic mean by the Butland widths", () => {
    // h = (1, 2), m = (1, 4): w1 = 5, w2 = 4, d1 = 9 / (5 + 1) = 3/2.
    // Ends: (4 - 4) / 3 = 0 has no sign of m0; (5 * 4 - 2) / 3 = 6.
    assert.deepEqual(resolvePchipSlopes([1, 2], [1, 4]), [0, 1.5, 6]);
  });

  test("flattens an interior extremum", () => {
    assert.deepEqual(resolvePchipSlopes([1, 1], [1, -1]), [2, 0, -2]);
  });

  test("refuses empty, mismatched or nonpositive widths", () => {
    const message: RegExp = /^Error: Positive widths and matching secants required$/;
    assert.throws(() => resolvePchipSlopes([], []), message);
    assert.throws(() => resolvePchipSlopes([1, 1], [1]), message);
    assert.throws(() => resolvePchipSlopes([1, 0], [1, 1]), message);
  });
});
