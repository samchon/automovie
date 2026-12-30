import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { createNaturalSpline } from "./createNaturalSpline";

describe("createNaturalSpline", () => {
  test("keeps the knots and samples used to solve the natural curvatures", () => {
    const x = [0, 1, 2];
    const y = [0, 1, 0];
    const spline = createNaturalSpline(x, y);
    x[1] = 1.5;
    y[1] = 5;
    assert.deepEqual(spline.xs, [0, 1, 2]);
    assert.deepEqual(spline.ys, [0, 1, 0]);
    assert.deepEqual([...spline.curvatures], [0, -3, 0]);
  });

  test("solves the uneven four-knot curvatures by hand", () => {
    // Knots 0, 1, 3, 4 with values 0, 2, 1, 3: the two interior continuity
    // equations 6 M1 + 2 M2 = -15 and 2 M1 + 6 M2 = 15 give -3.75 and 3.75.
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline([0, 1, 3, 4], [0, 2, 1, 3]);
    [0, -3.75, 3.75, 0].forEach((m: number, i: number): void =>
      assert.ok(Math.abs(spline.curvatures[i]! - m) <= 1e-12, `M${i} ${spline.curvatures[i]}`),
    );
  });

  test("solves the even three-knot curvatures by hand", () => {
    // 4 M1 = 6 ((1 - 0) / 1 - (0 - 1) / 1) = 12, so M1 = 3.
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline(
      [-1, 0, 1],
      [1, 0, 1],
    );
    assert.deepEqual(spline.curvatures, [0, 3, 0]);
  });

  test("meets each interior knot's continuity equation on uneven knots", () => {
    const xs: number[] = [0, 0.25, 0.6, 1];
    const ys: number[] = [1.1, 0.3, 0.9, 0.4];
    const { curvatures: m }: IAutoMovieNaturalCubicSpline = createNaturalSpline(
      xs,
      ys,
    );
    assert.equal(m[0], 0);
    assert.equal(m[3], 0);
    // h0 M[i-1] + 2 (h0 + h1) M[i] + h1 M[i+1] = 6 (slope right - slope left).
    for (let i: number = 1; i <= 2; i++) {
      const h0: number = xs[i]! - xs[i - 1]!;
      const h1: number = xs[i + 1]! - xs[i]!;
      const left: number =
        h0 * m[i - 1]! + 2 * (h0 + h1) * m[i]! + h1 * m[i + 1]!;
      const right: number =
        6 * ((ys[i + 1]! - ys[i]!) / h1 - (ys[i]! - ys[i - 1]!) / h0);
      assert.ok(Math.abs(left - right) <= 1e-12, `knot ${i}: ${left} ${right}`);
    }
  });

  test("keeps a two-knot spline straight", () => {
    assert.deepEqual(createNaturalSpline([0, 2], [1, 5]).curvatures, [0, 0]);
  });
});
