import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { createNaturalSpline } from "./createNaturalSpline";
import { readNaturalSpline } from "./readNaturalSpline";

describe("readNaturalSpline", () => {
  test("shares the two endpoint curvatures across the entire interior jet", () => {
    const spline = createNaturalSpline([0, 1, 3, 4], [0, 2, 1, 3]);
    const curvatures: number[] = [...spline.curvatures];
    let reads: number = 0;
    for (const i of [1, 2])
      Object.defineProperty(curvatures, i, {
        get(): number { ++reads; return spline.curvatures[i]!; },
      });
    assert.deepEqual(readNaturalSpline({ ...spline, curvatures }, 2), [1.5, -1.125, 0]);
    assert.equal(reads, 2);
  });

  test("uses the far ordinate once for the value and derivatives of a span", () => {
    let reads: number = 0;
    const ys: number[] = [1, 0];
    Object.defineProperty(ys, 1, { get(): number { ++reads; return 0; } });
    const spline: IAutoMovieNaturalCubicSpline = { xs: [0, 1], ys, curvatures: [0, 0] };
    const [value, slope, curvature]: [number, number, number] = readNaturalSpline(spline, 0.25);
    assert.ok(Math.abs(value - 0.75) < 1e-14 && Math.abs(slope + 1) < 1e-14 && Math.abs(curvature) < 1e-14);
    assert.equal(reads, 1);
  });

  test("reads the uneven four-knot spline inside a span and along both end tangents", () => {
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline([0, 1, 3, 4], [0, 2, 1, 3]);
    // At x = 2, the middle of the span [1, 3] whose curvatures are -3.75 and 3.75.
    const [value, slope, curvature] = readNaturalSpline(spline, 2);
    assert.ok(Math.abs(value - 1.5) <= 1e-12 && Math.abs(slope + 1.125) <= 1e-12 && Math.abs(curvature) <= 1e-12);
    // The end slopes are -2.625 / -1 = 2.625 at the start and (5.625 - 3) / 1 at the end.
    assert.ok(Math.abs(readNaturalSpline(spline, -1)[0] + 2.625) <= 1e-12);
    const after = readNaturalSpline(spline, 5);
    assert.ok(Math.abs(after[0] - 5.625) <= 1e-12 && Math.abs(after[1] - 2.625) <= 1e-12 && after[2] === 0);
  });

  test("reads an even spline's stationary median and mirrored jets", () => {
    // The half-cubic 1.5x² ∓ 0.5x³ has zero median slope and zero end curvature.
    const spline: IAutoMovieNaturalCubicSpline = {
      xs: [-1, 0, 1],
      ys: [1, 0, 1],
      curvatures: [0, 3, 0],
    };
    assert.deepEqual(readNaturalSpline(spline, 0), [0, 0, 3]);
    assert.deepEqual(readNaturalSpline(spline, 0.5), [0.3125, 1.125, 1.5]);
    assert.deepEqual(readNaturalSpline(spline, -0.5), [0.3125, -1.125, 1.5]);
  });

  test("reads every knot's own value exactly", () => {
    const xs: number[] = [0, 0.25, 0.6, 1];
    const ys: number[] = [1.1, 0.3, 0.9, 0.4];
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline(xs, ys);
    assert.deepEqual(
      xs.map((x: number): number => readNaturalSpline(spline, x)[0]),
      ys,
    );
  });
});
