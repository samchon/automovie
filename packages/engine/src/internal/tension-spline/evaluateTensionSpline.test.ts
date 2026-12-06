import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateTensionSpline } from "./evaluateTensionSpline";

describe("evaluateTensionSpline", () => {
  const xs: number[] = [0, 1, 3];
  const ys: number[] = [0, 2, 6];
  const flat: number[] = [0, 0, 0];

  test("hits each knot", () => {
    assert.equal(evaluateTensionSpline(xs, ys, flat, 3, 0, 1, 0), 0);
    assert.equal(evaluateTensionSpline(xs, ys, flat, 3, 0, 1, 1), 2);
    assert.equal(evaluateTensionSpline(xs, ys, flat, 3, 0, 1, 3), 6);
  });

  test("finds the segment holding the abscissa", () => {
    // Without curvature each segment is its chord.
    assert.ok(Math.abs(evaluateTensionSpline(xs, ys, flat, 3, 0, 0, 0.5) - 1) <= 1e-15);
    assert.ok(Math.abs(evaluateTensionSpline(xs, ys, flat, 3, 0, 0, 2) - 4) <= 1e-15);
  });

  test("holds the end values outside an open profile", () => {
    assert.equal(evaluateTensionSpline(xs, ys, flat, 3, 0, 1, -5), 0);
    assert.equal(evaluateTensionSpline(xs, ys, flat, 3, 0, 1, 7), 6);
  });

  test("wraps a periodic abscissa and closes the wrap segment", () => {
    // Period 4: x = 9 lands on x = 1; x = 3.5 halves the chord from 6 to 0.
    assert.equal(evaluateTensionSpline(xs, ys, flat, 3, 4, 0, 9), 2);
    assert.ok(Math.abs(evaluateTensionSpline(xs, ys, flat, 3, 4, 0, 3.5) - 3) <= 1e-15);
    assert.ok(Math.abs(evaluateTensionSpline(xs, ys, flat, 3, 4, 0, -0.5) - 3) <= 1e-15);
  });

  test("returns the only value of a single knot", () => {
    assert.equal(evaluateTensionSpline([1], [9], [0], 1, 0, 0, 4), 9);
  });
});
