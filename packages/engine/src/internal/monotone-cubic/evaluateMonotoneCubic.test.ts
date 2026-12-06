import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateMonotoneCubic } from "./evaluateMonotoneCubic";

describe("evaluateMonotoneCubic", () => {
  const xs: number[] = [0, 1, 3];
  const ys: number[] = [0, 4, 4];
  const flat: number[] = [0, 0, 0];

  test("hits every knot exactly", () => {
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 0, 0), 0);
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 0, 1), 4);
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 0, 3), 4);
  });

  test("weighs both ends equally at a segment's middle with flat slopes", () => {
    // The Hermite value bases are 1/2 and 1/2 at t = 1/2.
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 0, 0.5), 2);
  });

  test("reproduces a line from its own slope", () => {
    const value: number = evaluateMonotoneCubic(
      [0, 1, 3],
      [0, 2, 6],
      [2, 2, 2],
      3,
      0,
      1.75,
    );
    assert.ok(Math.abs(value - 3.5) <= 1e-15);
  });

  test("holds the end values outside an open profile", () => {
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 0, -2), 0);
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 0, 9), 4);
  });

  test("wraps a periodic abscissa into the first period", () => {
    // Period 4: x = 8.5 and x = -3.5 both land on x = 0.5.
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 4, 8.5), 2);
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 4, -3.5), 2);
  });

  test("closes the wrap segment from the last knot to the next first", () => {
    // Period 4: x = 3.5 is the middle of the wrap segment from 4 back to 0.
    assert.equal(evaluateMonotoneCubic(xs, ys, flat, 3, 4, 3.5), 2);
  });

  test("returns the only value of a single knot", () => {
    assert.equal(evaluateMonotoneCubic([2], [7], [0], 1, 0, 5), 7);
  });
});
