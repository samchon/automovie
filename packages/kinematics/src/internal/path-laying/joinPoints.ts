import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { ISplinePoint } from "./ISplinePoint";
import type { IWayPart } from "./IWayPart";
import type { IWayPoint } from "./IWayPoint";
import { fitSpline } from "./fitSpline";
import { roundPoints } from "./roundPoints";

/**
 * Join points by splines that end at each corner.
 *
 * With `timed` the parameter is the share of the time. Two neighbours at one value are then
 * a stand with no slope at either, both ends without a slope rest, and so does a corner. A
 * slope that the spline chose is shortened where it would lead past a neighbour and back.
 *
 * A point with a round is moved within it first. The ends of the way, its corners and its
 * stands keep their values.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): shape-limited Hermite and endpoint secant slopes.
 * @param same Whether two values are one, so that only rest can be between them.
 * @param work Charged an attempt for each spline, and what each one charges for itself.
 */
export function joinPoints(
  points: readonly IWayPoint[],
  timed: boolean,
  same: (a: readonly number[], b: readonly number[]) => boolean,
  tolerance?: number,
  work?: IAutoMovieWorkObserver,
): IWayPart {
  if (!points.some((point, index) => index > 0 && point.incoming))
    return joinContinuous(points, timed, same, tolerance, work);
  // Each incoming state closes one spline. Never let a neighbour across
  // the cut influence even an inferred tangent on this side.
  const times: number[] = [points[0]!.at];
  const coefficients: number[] = [];
  let splitBend = false;
  let first = 0;
  for (let i = 1; i < points.length; ++i) {
    const end = points[i]!;
    if (!end.incoming && i + 1 < points.length) continue;
    const run = points.slice(first, i);
    run.push(end.incoming ? { ...end, ...end.incoming } : end);
    const part = joinContinuous(run, timed, same, tolerance, work);
    if (part.unresolved) return part;
    if (part.splitBend) splitBend = true;
    for (let k = 1; k < part.times.length; ++k) times.push(part.times[k]!);
    for (const value of part.coefficients) coefficients.push(value);
    first = i;
  }
  const last = points.at(-1)!;
  return {
    times, coefficients,
    ...(splitBend && { splitBend: true as const }),
    ...(last.incoming && { terminal: Float64Array.from(last.value) }),
  };
}

function joinContinuous(
  points: readonly IWayPoint[],
  timed: boolean,
  same: (a: readonly number[], b: readonly number[]) => boolean,
  tolerance?: number,
  work?: IAutoMovieWorkObserver,
): IWayPart {
  const last: number = points.length - 1;
  const width: number = points[0]!.value.length;
  const rest: readonly number[] = points[0]!.value.map(() => 0);
  const slopes: (readonly number[] | null)[] = points.map(({ slope }) => slope);
  const cuts: Set<number> = new Set([0, last]);
  const moves = (index: number): boolean => points[index]!.slope?.some((
    value,
  ) => value !== 0) ??
    false;
  points.forEach((point, index) => {
    if (point.corner) cuts.add(index);
    if (!timed) return;
    if (index === 0 || index === last || point.corner) slopes[index] ??= rest;
    if (
      index === last || moves(index) || moves(index + 1) || !same(point.value, points[index + 1]!.value)
    )
      return;
    for (const one of [index, index + 1]) {
      slopes[one] = rest;
      cuts.add(one);
    }
  });

  const times: number[] = [points[0]!.at];
  let splitBend: boolean = false;
  const coefficients: number[] = [];
  const borders: readonly number[] = [...cuts].sort((a, b) => a - b);
  for (let run: number = 1; run < borders.length; ++run) {
    const [from, to] = [borders[run - 1]!, borders[run]!];
    const placed: readonly (readonly number[])[] = roundPoints(
      points.slice(from, to + 1).map(({ at, value, round }, index) => ({
        at,
        value,
        slope: slopes[from + index]!,
        round: index === 0 || index === to - from ? 0 : round,
      })),
      work,
    );
    const hard: Map<number, readonly number[]> = new Map();
    let part: IWayPart | null = null;
    // Run at most 2 global spline solves, then locally clamp any remaining steep Hermite slopes in O(P).
    for (let pass: number = 0; !part; ++pass) {
      work?.debit("attempts");
      const fitted: IWayPart = fitSpline(
        points.slice(from, to + 1).map((point, index): ISplinePoint => {
          const stated: ISplinePoint["slope"] = slopes[from + index]!;
          return {
            at: point.at,
            value: placed[index]!,
            bend: point.bend,
            slope: hard.get(from + index) ?? stated,
            hard: hard.has(from + index),
          };
        }),
        tolerance,
        work,
      );
      if (fitted.unresolved) return fitted;
      if (!timed) {
        part = fitted;
        break;
      }
      const found: number = hard.size;
      let piece: number = 0;
      for (let index: number = from + 1; index < to; ++index) {
        const targetAt: number = points[index]!.at;
        while (piece < fitted.times.length && fitted.times[piece]! < targetAt)
          ++piece;
        if (slopes[index] || hard.has(index)) continue;
        const slope: readonly number[] = rest.map(
          (_, c) => fitted.coefficients[4 * (width * piece + c) + 1]!,
        );
        const share: number = slopeShare(points, placed, from, index, slope);
        if (share < 1) hard.set(index, slope.map((value) => share * value));
      }
      if (hard.size === found) {
        part = fitted;
      } else if (pass >= 1) {
        // Clamp any remaining over-steep slopes directly via local Hermite piece assembly in O(P).
        work?.debit("operations", fitted.coefficients.length);
        part =
          assembleClampedHermite(fitted, points, placed, slopes, hard, from, to, width);
      }
    }
    times.push(...part.times.slice(1));
    if (part.splitBend) splitBend = true;
    coefficients.push(...part.coefficients);
  }
  return { times, coefficients, ...(splitBend && { splitBend: true as const }) };
}

/** Maximum scale factor in `(0, 1]` keeping `slope` within `STEEPEST` times both adjacent secants. */
function slopeShare(
  points: readonly IWayPoint[],
  placed: readonly (readonly number[])[],
  from: number,
  index: number,
  slope: readonly number[],
): number {
  let share: number = 1;
  for (const near of [index - 1, index]) {
    const a: readonly number[] = placed[near - from]!;
    const b: readonly number[] = placed[near + 1 - from]!;
    let along: number = 0;
    let distSq: number = 0;
    for (let c: number = 0; c < slope.length; ++c) {
      const diff: number = b[c]! - a[c]!;
      along += diff * slope[c]!;
      distSq += diff * diff;
    }
    const most: number =
      (STEEPEST * distSq) / (points[near + 1]!.at - points[near]!.at);
    if (along < 0) return 0;
    if (along > most) share = Math.min(share, most / along);
  }
  return share;
}

/**
 * Rebuild Hermite cubic pieces in O(P) using the already-solved spline slopes clamped by `hard`,
 * avoiding further O(P^2) global tridiagonal spline re-solves.
 */
function assembleClampedHermite(
  fitted: IWayPart,
  points: readonly IWayPoint[],
  placed: readonly (readonly number[])[],
  slopes: readonly (readonly number[] | null)[],
  hard: ReadonlyMap<number, readonly number[]>,
  from: number,
  to: number,
  width: number,
): IWayPart {
  const knotCount: number = fitted.times.length;
  const pieceCount: number = knotCount - 1;
  const knotValues: (readonly number[])[] = new Array(knotCount);
  const knotSlopes: (readonly number[])[] = new Array(knotCount);
  for (let k: number = 0; k < pieceCount; ++k) {
    const vals: number[] = new Array(width);
    const slps: number[] = new Array(width);
    for (let c: number = 0; c < width; ++c) {
      const base: number = 4 * (width * k + c);
      vals[c] = fitted.coefficients[base]!;
      slps[c] = fitted.coefficients[base + 1]!;
    }
    knotValues[k] = vals;
    knotSlopes[k] = slps;
  }
  // End knot value & slope from last piece evaluated at its end.
  {
    const lastPiece: number = pieceCount - 1;
    const len: number = fitted.times[knotCount - 1]! - fitted.times[lastPiece]!;
    const vals: number[] = new Array(width);
    const slps: number[] = new Array(width);
    for (let c: number = 0; c < width; ++c) {
      const base: number = 4 * (width * lastPiece + c);
      const a0: number = fitted.coefficients[base]!;
      const a1: number = fitted.coefficients[base + 1]!;
      const a2: number = fitted.coefficients[base + 2]!;
      const a3: number = fitted.coefficients[base + 3]!;
      vals[c] = a0 + len * (a1 + len * (a2 + len * a3));
      slps[c] = a1 + len * (2 * a2 + 3 * len * a3);
    }
    knotValues[knotCount - 1] = vals;
    knotSlopes[knotCount - 1] = slps;
  }
  // Overwrite slopes at every original interior point that has a clamped `hard` slope or exceeds STEEPEST.
  let piece: number = 0;
  for (let index: number = from + 1; index < to; ++index) {
    const targetAt: number = points[index]!.at;
    while (piece < knotCount && fitted.times[piece]! < targetAt) ++piece;
    const clamped: readonly number[] | undefined = hard.get(index);
    if (clamped !== undefined) {
      knotSlopes[piece] = clamped;
    } else if (!slopes[index]) {
      const current: readonly number[] = knotSlopes[piece]!;
      const share: number = slopeShare(points, placed, from, index, current);
      if (share < 1) knotSlopes[piece] = current.map((v) => share * v);
    }
  }
  const coefficients: Float64Array = new Float64Array(4 * width * pieceCount);
  for (let k: number = 0; k < pieceCount; ++k) {
    const len: number = fitted.times[k + 1]! - fitted.times[k]!;
    const v0: readonly number[] = knotValues[k]!;
    const s0: readonly number[] = knotSlopes[k]!;
    const v1: readonly number[] = knotValues[k + 1]!;
    const s1: readonly number[] = knotSlopes[k + 1]!;
    for (let c: number = 0; c < width; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        4 * (width * k + c),
        len,
        v0[c]!,
        s0[c]!,
        v1[c]!,
        s1[c]!,
      );
  }
  return { times: fitted.times, coefficients: [...coefficients] };
}

/** Slope over the mean one from which a cubic between two values turns back. */
const STEEPEST = 3;
