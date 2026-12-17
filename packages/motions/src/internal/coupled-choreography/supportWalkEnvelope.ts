import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
} from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { supportWalkHeights } from "./supportWalkHeights";

/**
 * A quadratic B-spline below all of the walking roots. Its nonnegative
 * basis lets us lower controls after testing each polynomial overlap in
 * Bernstein form. Its acceleration is one second difference divided by
 * the squared knot spacing. Bound those differences on the control polygon,
 * never by playing the auxiliary parabolas as the body trajectory.
 */
export function supportWalkEnvelope(
  roots: readonly IAutoMovieMotionHumanPreparedCurve[],
): ReturnType<typeof supportWalkHeights> {
  const base = roots[0]!;
  const start = base.times[0]!;
  const end = base.times.at(-1)!;
  const span = end - start;
  // A half-cell at the largest allowed acceleration contributes at most
  // the contact refinement budget to the displacement.
  const count = Math.max(2, Math.ceil(span / Math.sqrt(
    8 * AutoMovieCoreFilmTolerance.REFINEMENT / AutoMovieCoreGravity.STANDARD,
  )));
  const h = span / count;
  const grid = Array.from(
    { length: count + 2 },
    (_, i) => start + (i - 0.5) * h,
  );
  const q = grid.map(() => Infinity);
  for (const curve of roots) {
    const read = prepareReadPreparedVector(curve);
    const origin = read(start).y;
    for (const [i, t] of grid.entries())
      q[i] =
        Math.min(q[i]!, read(Math.max(start, Math.min(t, end))).y - origin);
  }
  q[0] = 0;
  q[1] = 0;
  q[count] = Math.min(q[count]!, q[count + 1]!);
  q[count + 1] = q[count]!;
  const limits = q.slice();
  for (const curve of roots) {
    const width = curve.degree + 1;
    const origin = prepareReadPreparedVector(curve)(start).y;
    for (let k = 0; k + 1 < curve.times.length; ++k) {
      const from = curve.times[k]!;
      const until = curve.times[k + 1]!;
      const offset = (3 * k + 1) * width;
      const source = Array.from({ length: 6 }, (_, j) =>
        j < width ? curve.coefficients[offset + j]! : 0,
      );
      source[0]! -= origin;
      for (let i = Math.max(
        0,
        Math.floor((from - start) / h),
      ); i < count; ++i) {
        const cell = start + i * h;
        if (cell >= until) break;
        const a = Math.max(cell, from);
        const b = Math.min(start + (i + 1) * h, until);
        if (b <= a) continue;
        const bound = restrict(source, a - from, b - a);
        const u = (a - cell) / h;
        const v = (b - cell) / h;
        for (let j = 0; j <= 5; ++j) {
          // Degree elevation of u and u² on this overlap.
          const mean = u + (v - u) * j / 5;
          const square = u * u +
            2 * u * (v -
            u) * j / 5 +
            (v -
            u) ** 2 * j * (j -
            1) / 20;
          const left = (1 - 2 * mean + square) / 2;
          const right = square / 2;
          const middle = 1 - left - right;
          const excess = left * q[i]! + middle * q[i +
            1]! + right * q[i +
            2]! -
            bound[j]!;
          if (excess <= 0) continue;
          const weight = i === 0 ? right : i === 1 ? middle + right : 1;
          if (weight === 0) continue;
          for (let p = Math.max(i, 2); p <= i + 2; ++p)
            limits[p] = Math.min(limits[p]!, q[p]! - excess / weight);
        }
      }
    }
  }
  limits[count] = Math.min(limits[count]!, limits[count + 1]!);
  limits[count + 1] = limits[count]!;
  // A common level course is already feasible. Reconstructing it from
  // tangent parabolas introduces roundoff into two zero derivatives.
  if (limits.every((height) => height === 0))
    return [{ start, height: 0, speed: 0, acceleration: 0 }];
  const arcs = supportWalkHeights(grid, (_, i) => limits[i]!);
  let row = 0;
  for (const [i, t] of grid.entries()) {
    while (row + 1 < arcs.length && arcs[row + 1]!.start <= t) ++row;
    const arc = arcs[row]!;
    const dt = t - arc.start;
    q[i] =
      Math.min(limits[i]!, arc.height + dt * (arc.speed + arc.acceleration * dt / 2));
  }
  return Array.from({ length: count }, (_, i) => ({
    start: start + i * h,
    height: (q[i]! + q[i + 1]!) / 2,
    speed: (q[i + 1]! - q[i]!) / h,
    acceleration: (q[i]! - 2 * q[i + 1]! + q[i + 2]!) / (h * h),
  }));
}

/** Translate and scale a local quintic, then elevate powers to Bernstein coefficients. */
function restrict(
  source: readonly number[],
  shift: number,
  width: number,
): number[] {
  const c = source.slice();
  for (let i = 4; i >= 0; --i)
    for (let j = i; j < 5; ++j) c[j]! += shift * c[j + 1]!;
  for (let i = 1; i <= 5; ++i) c[i]! *= width ** i;
  return c.map((_, i) => {
    let value = c[0]!;
    let factor = 1;
    for (let j = 1; j <= i; ++j) {
      factor *= (i + 1 - j) / (6 - j);
      value += factor * c[j]!;
    }
    return value;
  });
}
