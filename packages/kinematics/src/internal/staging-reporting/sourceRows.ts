import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { firstTableRow } from "../least-work/firstTableRow";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { rowPlane } from "./rowPlane";
import { sourceFollower } from "./sourceFollower";

/** A coordinate less one column of a table over another coordinate. */
export function sourceRows(
  context: IMeasureContext,
  number: number,
  follower: number,
  leader: number,
  rows: Float64Array,
  width: number,
  column: number,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  // Compare local displacements throughout. A large offset followed by a
  // tiny movement would otherwise round to the same row for most of a piece.
  function crossings(curve: Float64Array, duration: number): AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] {
    const c1: number = curve[1]!;
    const c2: number = curve[2]!;
    const c3: number = curve[3]!;
    if (c1 === 0 && c2 === 0 && c3 === 0) return [];
    const origin: number = curve[0]!;
    const isLinear: boolean = c2 === 0 && c3 === 0;
    const linearDelta: number = isLinear ? c1 * duration : 0;
    const linearEnd: number = origin + linearDelta;
    const local = Float64Array.of(0, c1, c2, c3);
    const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(local, 0, duration);
    const found: AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
    for (let at = firstTableRow(rows, width, origin, min); at < rows.length; at += width) {
      const value: number = rows[at]!;
      const level: number = value - origin;
      if (level > max) break;
      if (isLinear) {
        const pad: number =
          4 * Number.EPSILON * (Math.abs(origin) + Math.abs(linearDelta) + Math.abs(value));
        if (c1 > 0 ? value <= origin || value > linearEnd + pad : value >= origin || value < linearEnd - pad)
          continue;
      }
      found.push(...AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(curve, duration, value).interior);
    }
    return found;
  }
  // Between adjacent motion seconds the leader may cross several rows.
  // A continuous linear table reaches its extremes at the ends or a row.
  function columnRange(curve: Float64Array, duration: number): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
    const { addOutwardIntervals: add, multiplyOutwardIntervals: multiply } = AutoMovieGeometryOutwardIntervalOperations;
    const origin: number = curve[0]!;
    const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(Float64Array.of(0, curve[1]!, curve[2]!, curve[3]!), 0, duration);
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const change of [min, max]) {
      const line = rowPlane(rows, width, column, origin, change);
      const fixed: number = line.origin?.[0] ?? origin;
      const delta = add(add([origin, origin], [-fixed, -fixed]), [change, change]);
      const slope: number = line.slopes[0]!;
      const value = add([line.base, line.base], multiply([slope, slope], delta));
      low = Math.min(low, value[0]);
      high = Math.max(high, value[1]);
    }
    for (let at = firstTableRow(rows, width, origin, min); at < rows.length && rows[at]! - origin <= max; at += width) {
      low = Math.min(low, rows[at + column]!);
      high = Math.max(high, rows[at + column]!);
    }
    return [low, high];
  }
  return sourceFollower(
    context,
    number,
    follower,
    [leader],
    crossings,
    ([value], change) => rowPlane(rows, width, column, value!, change),
    interval,
    columnRange,
  );
}
