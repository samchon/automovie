import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { rowPlane } from "../staging-reporting/rowPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IJointStretch } from "./IJointStretch";
import { firstTableRow } from "./firstTableRow";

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
  const { overflowsBinary64 } = AutoMovieGeometryMath;
  const origin: number = other![0]!;
  const o1: number = other![1]!;
  const o2: number = other![2]!;
  const o3: number = other![3]!;
  const { min: otherMin, max: otherMax } = o1 === 0 && o2 === 0 && o3 === 0
    ? { min: 0, max: 0 }
    : Cubic.cubicHullBounds(Float64Array.of(0, o1, o2, o3), 0, seconds);
  const ownOrigin: number = own![0]!;
  const w1: number = own![1]!;
  const w2: number = own![2]!;
  const w3: number = own![3]!;
  const { min: dMin, max: dMax } = w1 === 0 && w2 === 0 && w3 === 0
    ? { min: 0, max: 0 }
    : Cubic.cubicHullBounds(Float64Array.of(0, w1, w2, w3), 0, seconds);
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
