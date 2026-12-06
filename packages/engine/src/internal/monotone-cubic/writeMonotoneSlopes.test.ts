import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeMonotoneSlopes } from "./writeMonotoneSlopes";

describe("writeMonotoneSlopes", () => {
  test("averages the neighbouring secants and flattens a step and its end", () => {
    // Secants 1, 2 and 0: the mean 1.5 at knot 1, zero beside the flat run.
    assert.deepEqual(slopes([0, 1, 2, 3], [0, 1, 3, 3]), [1, 1.5, 0, 0]);
    // Secants 1 and -1 change sign at knot 1, an extremum kept flat.
    assert.equal(slopes([0, 1, 2], [0, 1, 0])[1], 0);
  });

  test("scales a slope pair outside the radius-3 circle back onto it", () => {
    // Secants 10 and 0.1: the first pair (1, 0.505) is inside the circle, the
    // second (50.5, 1) is scaled by 3 / |(50.5, 1)|.
    const tau: number = 3 / Math.hypot(50.5, 1);
    const [first, middle, last] = slopes([0, 1, 2], [0, 10, 10.1]);
    assert.equal(first, 10);
    assert.ok(Math.abs(middle! - tau * 5.05) <= 1e-12);
    assert.ok(Math.abs(last! - tau * 0.1) <= 1e-12);
  });

  test("takes the wrap secant at a periodic first knot", () => {
    // Period 3 wraps 2 back to 0, a secant of -2 that flattens knot 0.
    assert.equal(slopes([0, 1, 2], [0, 1, 2], 3)[0], 0);
    // Period 4 wraps -1 back to 0 over 2, a secant of 0.5 averaged with 1.
    assert.equal(slopes([0, 1, 2], [0, 1, -1], 4)[0], 0.75);
  });

  test("keeps the one-sided secant at an open profile's ends", () => {
    // Secants 2 and 4 over widths 1 and 2.
    assert.deepEqual(slopes([0, 1, 3], [0, 2, 10]), [2, 3, 4]);
  });

  test("writes 0 for one knot and nothing for none", () => {
    assert.deepEqual(slopes([5], [7]), [0]);
    const out: number[] = [9];
    writeMonotoneSlopes([], [], 0, 0, out);
    assert.deepEqual(out, [9]);
  });
});

function slopes(knots: number[], values: number[], period: number = 0): number[] {
  const out: Float64Array = new Float64Array(knots.length).fill(Number.NaN);
  writeMonotoneSlopes(knots, values, knots.length, period, out);
  return [...out];
}
