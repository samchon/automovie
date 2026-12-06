import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction, toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { isMonotoneHermite } from "./isMonotoneHermite";

const n = (value: number) => toMotionKeyFraction(value);

describe("isMonotoneHermite", () => {
  test("admits tangents inside the Fritsch–Carlson region and its boundary", () => {
    assert.equal(isMonotoneHermite(n(1), n(1), n(1)), true);
    assert.equal(isMonotoneHermite(n(1), n(0), n(3)), true);
    // α = β = 3 meets φ = α - (2α + β - 3)² / (3(α + β - 2)) = 0.
    assert.equal(isMonotoneHermite(n(1), n(3), n(3)), true);
  });

  test("refuses tangents past the region or against the slope", () => {
    assert.equal(isMonotoneHermite(n(1), makeMotionKeyFraction(31n, 10n), makeMotionKeyFraction(31n, 10n)), false);
    assert.equal(isMonotoneHermite(n(1), n(-0.5), n(1)), false);
    assert.equal(isMonotoneHermite(n(1), n(4.5), n(0)), false);
  });

  test("mirrors a falling slope and requires flat tangents on a flat span", () => {
    assert.equal(isMonotoneHermite(n(-1), n(-3), n(-3)), true);
    assert.equal(isMonotoneHermite(n(-1), n(-3.1), n(-3.1)), false);
    assert.equal(isMonotoneHermite(n(0), n(0), n(0)), true);
    assert.equal(isMonotoneHermite(n(0), n(0), n(1e-300)), false);
  });
});
