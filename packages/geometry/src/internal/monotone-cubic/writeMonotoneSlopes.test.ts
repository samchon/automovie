import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { writeMonotoneSlopes } from "./writeMonotoneSlopes";

describe("writeMonotoneSlopes", () => {
  test("averages the neighbouring secants and flattens a step and its end", () => {
    // Secants 1, 2 and 0: the mean 1.5 at knot 1, zero beside the flat run.
    assert.deepEqual(slopes([0, 1, 2, 3], [0, 1, 3, 3]), [1, 1.5, 0, 0]);
    // Secants 1 and -1 change sign at knot 1, an extremum kept flat.
    assert.equal(slopes([0, 1, 2], [0, 1, 0])[1], 0);
  });

  test("gives a slope at most three times the flatter secant beside it", () => {
    // Secants 10 and 0.1: their mean 5.05 would leave the range of the flat span.
    const [first, middle, last] = slopes([0, 1, 2], [0, 10, 10.1]);
    assert.equal(first, 10);
    assert.ok(Math.abs(middle! - 0.3) <= 1e-12);
    assert.ok(Math.abs(last! - 0.1) <= 1e-12);
  });

  test("writes the same curve from its other end", () => {
    // Steep and flat spans in turn, where each limit has another beside it.
    const [knots, values]: [number[], number[]] = [[0, 1, 2, 4, 5], [0, 10, 10.5, 40, 40.1]];
    const back: number[] = slopes(knots.map((x) => 5 - x).reverse(), [...values].reverse()).reverse();
    slopes(knots, values).forEach((slope, k) => assert.ok(Math.abs(slope + back[k]!) <= 1e-12, `knot ${k}`));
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
