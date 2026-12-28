import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { createNaturalSpline } from "../curve-interpolation/createNaturalSpline";
import { readNaturalSpline } from "../curve-interpolation/readNaturalSpline";
import { locateSpan } from "../sorted-search/locateSpan";
import type { ILoftOutline } from "./ILoftOutline";

/**
 * Join one outline's knots by a cubic between every two of its corners, or by
 * one exact periodic closed cubic when it has none.
 *
 * `phases` holds the knots' phases, increasing within one turn. An open arc is
 * the natural cubic through its knots. A closed outline solves the exact
 * `O(count)` cyclic tridiagonal C^2 periodic spline system by Sherman-Morrison
 * with one shared Thomas factorization for both coordinates.
 */
export function prepareLoftOutline(
  knots: readonly IAutoMovieConstructionLoft.IKnot[],
  phases: readonly number[],
): ILoftOutline {
  const count: number = knots.length;
  const corners: number[] = [];
  for (let i: number = 0; i < count; i++)
    if (knots[i]!.corner === true) corners.push(i);

  const cornerPhases: number[] = corners.map((i: number): number => phases[i]!);

  if (corners.length === 0) {
    const [splineX, splineY]: [
      IAutoMovieNaturalCubicSpline,
      IAutoMovieNaturalCubicSpline,
    ] = createPeriodicOutlineSplines(knots, phases);
    const base: number = phases[0]!;
    const hint: { span: number } = { span: -1 };
    return {
      phases,
      corners: cornerPhases,
      at: (
        phase: number,
      ): [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple] => {
        let wrapped: number = phase - Math.floor(phase - base);
        if (wrapped >= base + 1) wrapped = base;
        const [vx, dx, d2x] = readNaturalSpline(splineX, wrapped, hint);
        const [vy, dy, d2y] = readNaturalSpline(splineY, wrapped, hint);
        return [
          [vx, vy],
          [dx, dy],
          [d2x, d2y],
        ];
      },
    };
  }

  /** Spline over knots counted on without end round the outline. */
  function arc(
    first: number,
    last: number,
  ): [IAutoMovieNaturalCubicSpline, IAutoMovieNaturalCubicSpline] {
    const len: number = last - first + 1;
    const xs: number[] = new Array<number>(len);
    const y0: number[] = new Array<number>(len);
    const y1: number[] = new Array<number>(len);
    for (let i: number = first; i <= last; i++) {
      const turn: number = Math.floor(i / count);
      const index: number = i - turn * count;
      const out: number = i - first;
      const point: AutoMovieVector2Tuple = knots[index]!.point;
      xs[out] = phases[index]! + turn;
      y0[out] = 1000 * point[0];
      y1[out] = 1000 * point[1];
    }
    return [createNaturalSpline(xs, y0), createNaturalSpline(xs, y1)];
  }

  const arcs: [IAutoMovieNaturalCubicSpline, IAutoMovieNaturalCubicSpline][] =
    corners.map((from: number, i: number) =>
      arc(from, corners[i + 1] ?? corners[0]! + count),
    );
  const hints: { span: number }[] = arcs.map(() => ({ span: -1 }));
  const firstCornerPhase: number = cornerPhases[0]!;
  return {
    phases,
    corners: cornerPhases,
    at: (
      phase: number,
      within: number,
    ): [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple] => {
      let chosenIndex: number;
      let turn: number = 0;
      if (within < firstCornerPhase) {
        // The arc before the first corner is the last one, a turn earlier.
        chosenIndex = arcs.length - 1;
        turn = 1;
      } else {
        chosenIndex = locateSpan(cornerPhases, within, cornerPhases.length);
      }
      const chosen = arcs[chosenIndex]!;
      const hint = hints[chosenIndex]!;
      const x: number = phase + turn;
      const [vx, dx, d2x] = readNaturalSpline(chosen[0], x, hint);
      const [vy, dy, d2y] = readNaturalSpline(chosen[1], x, hint);
      return [
        [vx, vy],
        [dx, dy],
        [d2x, d2y],
      ];
    },
  };
}

/**
 * Solve the exact `O(n)` C^2 periodic cubic spline curvatures for `(x, y)`
 * over `n >= 3` knots on `[phases[0], phases[0] + 1]` by Sherman-Morrison
 * decomposition `A = T + u v^T` with `u = [h_{n-1}, 0, ..., 0, h_{n-1}]^T`,
 * `v = [1, 0, ..., 0, 1]^T`, keeping `T` strictly diagonally dominant SPD.
 */
function createPeriodicOutlineSplines(
  knots: readonly IAutoMovieConstructionLoft.IKnot[],
  phases: readonly number[],
): [IAutoMovieNaturalCubicSpline, IAutoMovieNaturalCubicSpline] {
  const n: number = knots.length;
  const xs: number[] = new Array<number>(n + 1);
  const yx: number[] = new Array<number>(n + 1);
  const yy: number[] = new Array<number>(n + 1);
  for (let i: number = 0; i < n; ++i) {
    const pt: AutoMovieVector2Tuple = knots[i]!.point;
    xs[i] = phases[i]!;
    yx[i] = 1000 * pt[0];
    yy[i] = 1000 * pt[1];
  }
  xs[n] = phases[0]! + 1;
  yx[n] = yx[0]!;
  yy[n] = yy[0]!;

  const h: Float64Array = new Float64Array(n);
  const sx: Float64Array = new Float64Array(n);
  const sy: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i) {
    const hi: number = xs[i + 1]! - xs[i]!;
    h[i] = hi;
    sx[i] = (yx[i + 1]! - yx[i]!) / hi;
    sy[i] = (yy[i + 1]! - yy[i]!) / hi;
  }

  const alpha: number = h[n - 1]!;
  const diag: Float64Array = new Float64Array(n);
  const rhsX: Float64Array = new Float64Array(n);
  const rhsY: Float64Array = new Float64Array(n);
  const rhsU: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i) {
    const prev: number = i === 0 ? n - 1 : i - 1;
    diag[i] = 2 * (h[prev]! + h[i]!);
    rhsX[i] = 6 * (sx[i]! - sx[prev]!);
    rhsY[i] = 6 * (sy[i]! - sy[prev]!);
  }
  // T = A - u v^T subtracts alpha from diag[0] and diag[n - 1].
  diag[0] = diag[0]! - alpha;
  diag[n - 1] = diag[n - 1]! - alpha;
  rhsU[0] = alpha;
  rhsU[n - 1] = alpha;

  // Shared Thomas forward elimination for rhsX, rhsY, rhsU.
  for (let i: number = 1; i < n; ++i) {
    const lower: number = h[i - 1]!;
    const factor: number = lower / diag[i - 1]!;
    diag[i] = diag[i]! - factor * lower;
    rhsX[i] = rhsX[i]! - factor * rhsX[i - 1]!;
    rhsY[i] = rhsY[i]! - factor * rhsY[i - 1]!;
    rhsU[i] = rhsU[i]! - factor * rhsU[i - 1]!;
  }

  // Shared back substitution.
  const wx: Float64Array = new Float64Array(n);
  const wy: Float64Array = new Float64Array(n);
  const z: Float64Array = new Float64Array(n);
  wx[n - 1] = rhsX[n - 1]! / diag[n - 1]!;
  wy[n - 1] = rhsY[n - 1]! / diag[n - 1]!;
  z[n - 1] = rhsU[n - 1]! / diag[n - 1]!;
  for (let i: number = n - 2; i >= 0; --i) {
    const upper: number = h[i]!;
    const inv: number = 1 / diag[i]!;
    wx[i] = (rhsX[i]! - upper * wx[i + 1]!) * inv;
    wy[i] = (rhsY[i]! - upper * wy[i + 1]!) * inv;
    z[i] = (rhsU[i]! - upper * z[i + 1]!) * inv;
  }

  // Sherman-Morrison update: 1 + v^T z = 1 + z[0] + z[n - 1] > 1.
  const denom: number = 1 + z[0]! + z[n - 1]!;
  const scaleX: number = (wx[0]! + wx[n - 1]!) / denom;
  const scaleY: number = (wy[0]! + wy[n - 1]!) / denom;
  const curvX: number[] = new Array<number>(n + 1);
  const curvY: number[] = new Array<number>(n + 1);
  for (let i: number = 0; i < n; ++i) {
    curvX[i] = wx[i]! - scaleX * z[i]!;
    curvY[i] = wy[i]! - scaleY * z[i]!;
  }
  curvX[n] = curvX[0]!;
  curvY[n] = curvY[0]!;
  return [
    { xs, ys: yx, curvatures: curvX },
    { xs, ys: yy, curvatures: curvY },
  ];
}
