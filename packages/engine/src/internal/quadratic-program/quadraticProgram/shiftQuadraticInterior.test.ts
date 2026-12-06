import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { shiftQuadraticInterior } from "./shiftQuadraticInterior";

describe("shiftQuadraticInterior", () => {
  test("lifts a block with a nonpositive entry to zero and then by the target", () => {
    // Block (−1, 3): target max(1, 0.3 / 2) = 1; (0, 4) + 1. Entry 0 is a zero-cone row.
    const values: Float64Array = Float64Array.of(-5, -1, 3);
    shiftQuadraticInterior(values, 1);
    assert.deepEqual(Array.from(values), [-5, 1, 5]);
  });

  test("lifts a positive block whose minimum is below the target", () => {
    const values: Float64Array = Float64Array.of(9, 0.5, 2);
    shiftQuadraticInterior(values, 1);
    assert.deepEqual(Array.from(values), [9, 1, 2.5]);
  });

  test("keeps a block already above its target", () => {
    // Target max(1, 6 / 2) = 3 lies below the minimum 20.
    const values: Float64Array = Float64Array.of(20, 40);
    shiftQuadraticInterior(values, 0);
    assert.deepEqual(Array.from(values), [20, 40]);
  });

  test("leaves a vector without an orthant block unchanged", () => {
    const values: Float64Array = Float64Array.of(-1);
    shiftQuadraticInterior(values, 1);
    assert.deepEqual(Array.from(values), [-1]);
  });
});
