import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations as Polynomial,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { rowPlane } from "../staging-reporting/rowPlane";
import { curveStretch } from "./curveStretch";
import { firstTableRow } from "./firstTableRow";
import { restartCubic } from "./restartCubic";
import { roundCorners } from "./roundCorners";
import { sumCubics } from "./sumCubics";

/**
 * Lay a coordinate as a table of another one, linear between its rows.
 *
 * Between two rows it is a line of a cubic, and so a cubic itself. Where the other one
 * passes a row its rate would jump, and that corner is rounded within the tolerance.
 *
 * @param rows Value of the other one and of the follower in turn.
 */
export function followTable(
  leader: IAutoMovieStagedCurve,
  rows: Float64Array,
  tolerance: number,
  interval?: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const knots = listCurveKnots(leader, interval?.start ?? -Infinity, interval?.end ?? Infinity);
  if (interval) knots.push(interval.start, interval.end);
  const seconds: readonly number[] = [...new Set(knots)].sort((a, b) => a - b);
  if (seconds.length === 1) {
    const second: number = seconds[0]!;
    const value: number = curveStretch(leader, { start: second, end: second })!.coefficients[0]!;
    const { base, origin, slopes } = rowPlane(rows, 2, 1, value);
    return {
      kind: "scalar", width: 1, times: Float64Array.of(second, second),
      coefficients: Float64Array.of(base + slopes[0]! * (value - (origin?.[0] ?? value)), 0, 0, 0),
    };
  }
  const times: number[] = [];
  const coefficients: number[] = [];
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const [start, end]: readonly [number, number] = [
      seconds[piece - 1]!,
      seconds[piece]!,
    ];
    const own: Float64Array = curveStretch(leader, {
      start,
      end: start,
    })!.coefficients;
    const passed: Polynomial.IGridRoot[] = [];
    const origin: number = own[0]!;
    const local: Float64Array = Float64Array.of(0, own[1]!, own[2]!, own[3]!);
    const { min, max } = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(local, 0, end - start);
    const firstRow: number = firstTableRow(rows, 2, origin, min);
    let row: number = firstRow;
    for (; row < rows.length; row += 2) {
      const level: number = rows[row]!;
      if (level - origin > max) break;
      passed.push(...Polynomial.encloseCubicLevel(own, end - start, level).interior);
    }
    // Keep both neighbouring rows for interpolating a value inside the hull.
    const nearby: Float64Array = rows.subarray(Math.max(0, firstRow - 2), row + 2);
    // Form the intercept at the piece's origin. A large absolute intercept
    // can lose the entire displacement when the leader is added back to it.
    const lineAt = (change: number): { readonly base: number; readonly rise: number } => {
      const high: number = firstTableRow(nearby, 2, origin, change, true);
      if (high === 0) return { base: nearby[1]!, rise: 0 };
      if (high === nearby.length) return { base: nearby[high - 1]!, rise: 0 };
      const low: number = high - 2;
      const rise: number = (nearby[high + 1]! - nearby[low + 1]!) / (nearby[high]! - nearby[low]!);
      return { base: nearby[low + 1]! + rise * (origin - nearby[low]!), rise };
    };
    const hidden: Map<number, number> = new Map();
    const candidates = new Set<number>([start, end]);
    for (const crossing of passed) {
      const root = Polynomial.projectCubicRoot(crossing, start);
      const lower: number = Math.max(start, root.start);
      const upper: number = Math.min(end, root.end);
      candidates.add(lower);
      candidates.add(upper);
      if (lower < upper) hidden.set(lower, Math.max(upper, hidden.get(lower) ?? lower));
    }
    const cuts = [...candidates].sort((a, b) => a - b);
    let unresolved: number = start;
    const at = (time: number): number => {
      const change: number = AutoMovieGeometryCubicPieceOperations.cubicValue(local, 0, time);
      const { base, rise } = lineAt(change);
      return base + rise * change;
    };
    for (let index: number = 1; index < cuts.length; ++index) {
      const left: number = cuts[index - 1]!;
      const right: number = cuts[index]!;
      const from: number = left - start;
      const to: number = right - start;
      const middle: number = from + (to - from) / 2;
      times.push(left);
      unresolved = Math.max(unresolved, hidden.get(left) ?? left);
      if (left < unresolved || !(from < middle && middle < to)) {
        // A change of row has no writable knot. Preserve the two played values.
        const first: number = at(from);
        coefficients.push(first, (at(to) - first) / (right - left), 0, 0);
        continue;
      }
      const { base, rise } = lineAt(AutoMovieGeometryCubicPieceOperations.cubicValue(local, 0, middle));
      coefficients.push(...restartCubic(sumCubics([local], [rise], base), from));
    }
  }
  const result: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.from([...times, seconds.at(-1)!]),
    coefficients: Float64Array.from(coefficients),
  };
  return tolerance > 0 ? roundCorners(result, tolerance) : result;
}
