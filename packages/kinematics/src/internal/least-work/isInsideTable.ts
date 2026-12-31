import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { rowPlane } from "../staging-reporting/rowPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IJointStretch } from "./IJointStretch";
import { firstTableRow } from "./firstTableRow";

const { cubicHullBounds } = AutoMovieGeometryCubicPieceOperations;
const { overflowsBinary64 } = AutoMovieGeometryMath;

/**
 * Conservative Bezier-hull certificate proving `own - table(other)` stays strictly inside
 * `[bounds.least - bounds.tolerance, bounds.most + bounds.tolerance]` over `[0, seconds]`,
 * allowing callers to skip exact row isolation when no fault is possible.
 */
export function isInsideTable(
  { seconds, curves: [own, other] }: IJointStretch,
  rows: Float64Array,
  width: number,
  column: number,
  bounds: ICubicBounds,
): boolean {
  if (seconds < 0 || rows.length < width || bounds.tolerance === Infinity)
    return false;
  const origin: number = other![0]!;
  const o1: number = other![1]!;
  const o2: number = other![2]!;
  const o3: number = other![3]!;
  const { min: otherMin, max: otherMax } = o1 === 0 && o2 === 0 && o3 === 0
    ? { min: 0, max: 0 }
    : cubicHullBounds(Float64Array.of(0, o1, o2, o3), 0, seconds);
  const ownOrigin: number = own![0]!;
  const w1: number = own![1]!;
  const w2: number = own![2]!;
  const w3: number = own![3]!;
  const { min: dMin, max: dMax } = w1 === 0 && w2 === 0 && w3 === 0
    ? { min: 0, max: 0 }
    : cubicHullBounds(Float64Array.of(0, w1, w2, w3), 0, seconds);
  const ownMin: number = ownOrigin + dMin;
  const ownMax: number = ownOrigin + dMax;
  if (
    overflowsBinary64(ownMin) ||
    overflowsBinary64(ownMax) ||
    overflowsBinary64(origin + otherMin) ||
    overflowsBinary64(origin + otherMax)
  )
    return false;
  // Keep far from binary64 overflow so `cubicAllowance` and `own - follower` cannot overflow.
  const limit: number = 1e100;
  if (
    Math.abs(ownMin) > limit ||
    Math.abs(ownMax) > limit ||
    Math.abs(origin) > limit ||
    Math.abs(otherMin) > limit ||
    Math.abs(otherMax) > limit ||
    seconds > limit
  )
    return false;
  // Exact single-segment fast-path: when `[origin + otherMin, origin + otherMax]` lies
  // inside a single affine segment of `rows`, `own(t) - table(other(t))` is one exact cubic,
  // avoiding independent-box overestimation when `own` and `other` move together.
  const xLo: number = origin + otherMin;
  const xHi: number = origin + otherMax;
  const lastRow: number = rows.length - width;
  let segBase: number | undefined;
  let segOrigin: number = 0;
  let segSlope: number = 0;
  if (xHi <= rows[0]!) {
    segBase = rows[column]!;
  } else if (xLo >= rows[lastRow]!) {
    segBase = rows[lastRow + column]!;
  } else {
    const nextIdx: number = firstTableRow(rows, width, origin, otherMin);
    let leftIdx: number = -1;
    if (
      nextIdx <= lastRow - width &&
      rows[nextIdx]! <= xLo &&
      xHi <= rows[nextIdx + width]!
    ) {
      leftIdx = nextIdx;
    } else if (
      nextIdx >= width &&
      nextIdx <= lastRow &&
      rows[nextIdx - width]! <= xLo &&
      xHi <= rows[nextIdx]!
    ) {
      leftIdx = nextIdx - width;
    }
    if (leftIdx >= 0) {
      const x0: number = rows[leftIdx]!;
      const x1: number = rows[leftIdx + width]!;
      if (x1 > x0) {
        const y0: number = rows[leftIdx + column]!;
        const y1: number = rows[leftIdx + width + column]!;
        const slope: number = (y1 - y0) / (x1 - x0);
        if (!overflowsBinary64(slope) && Math.abs(slope) <= limit) {
          segBase = y0;
          segOrigin = x0;
          segSlope = slope;
        }
      }
    }
  }
  if (segBase !== undefined) {
    const d0: number = ownOrigin - (segBase + segSlope * (origin - segOrigin));
    const d1: number = w1 - segSlope * o1;
    const d2: number = w2 - segSlope * o2;
    const d3: number = w3 - segSlope * o3;
    const { min: ddMin, max: ddMax } =
      d1 === 0 && d2 === 0 && d3 === 0
        ? { min: 0, max: 0 }
        : cubicHullBounds(Float64Array.of(0, d1, d2, d3), 0, seconds);
    const diffMin: number = d0 + ddMin;
    const diffMax: number = d0 + ddMax;
    const mag: number =
      Math.abs(ownMin) +
      Math.abs(ownMax) +
      Math.abs(segBase) +
      Math.abs(segSlope) * (Math.abs(origin - segOrigin) + Math.abs(otherMin) + Math.abs(otherMax)) +
      Math.abs(diffMin) +
      Math.abs(diffMax) +
      Math.abs(bounds.tolerance) +
      1;
    const pad: number = 64 * Number.EPSILON * mag;
    if (!overflowsBinary64(diffMin) && !overflowsBinary64(diffMax) && !overflowsBinary64(pad)) {
      const lowSafe: boolean =
        bounds.least === -Infinity ||
        diffMin > bounds.least - bounds.tolerance + pad;
      const highSafe: boolean =
        bounds.most === Infinity ||
        diffMax < bounds.most + bounds.tolerance - pad;
      if (lowSafe && highSafe) return true;
    }
  }
  let colMin: number = Infinity;
  let colMax: number = -Infinity;
  for (const change of [otherMin, otherMax]) {
    const line = rowPlane(rows, width, column, origin, change);
    const fixed: number = line.origin?.[0] ?? origin;
    const value: number = line.base + line.slopes[0]! * (origin - fixed + change);
    if (overflowsBinary64(value) || Math.abs(value) > limit) return false;
    if (value < colMin) colMin = value;
    if (value > colMax) colMax = value;
  }
  for (
    let at: number = firstTableRow(rows, width, origin, otherMin);
    at < rows.length && rows[at]! - origin <= otherMax;
    at += width
  ) {
    const value: number = rows[at + column]!;
    if (overflowsBinary64(value) || Math.abs(value) > limit) return false;
    if (value < colMin) colMin = value;
    if (value > colMax) colMax = value;
  }
  if (colMin > colMax) return false;
  const mag: number =
    Math.abs(ownMin) +
    Math.abs(ownMax) +
    Math.abs(colMin) +
    Math.abs(colMax) +
    Math.abs(bounds.tolerance) +
    1;
  const pad: number = 64 * Number.EPSILON * mag;
  if (overflowsBinary64(pad)) return false;
  const lowSafe: boolean =
    bounds.least === -Infinity ||
    ownMin - colMax > bounds.least - bounds.tolerance + pad;
  const highSafe: boolean =
    bounds.most === Infinity ||
    ownMax - colMin < bounds.most + bounds.tolerance - pad;
  return lowSafe && highSafe;
}
