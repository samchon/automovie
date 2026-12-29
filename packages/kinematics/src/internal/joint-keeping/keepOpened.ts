import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  type AutoMovieGeometryExactPolynomialsOperations as Polynomial,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { addCurves } from "../least-work/addCurves";
import { firstTableRow } from "../least-work/firstTableRow";
import { foldCurve } from "../least-work/foldCurve";
import { followTable } from "../least-work/followTable";
import { rowPlane } from "../staging-reporting/rowPlane";
import { keepRange } from "./keepRange";

/**
 * Let a joint rest at a stop that another joint moves, where its curve would pass it.
 *
 * What the joint is away from the stop is a curve as well, so it comes to rest at 0 as at a stop that stands, and then
 * goes along with the stop.
 *
 * @param by What opens the range, with its joint laid in `joints` already.
 * @param isRead Whether something asks for the value of the joint itself at a second.
 * @param near Greatest difference of two values of the joint that are one.
 * @param slack Way past the stop that counts as none.
 * @returns The curve or the value, or `null` where the joint stays within its range as it is.
 */
export function keepOpened(
  { coordinate: opening, rows }: IAutoMovieResolvedCoordinate.IBy,
  coordinate: number,
  { coordinates, still, interval }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still" | "interval">,
  isRead: (second: number) => boolean,
  near: number,
  slack: number,
): IAutoMovieStagedCurve | Float64Array | null {
  const curveOf = (number: number): IAutoMovieStagedCurve =>
    coordinates[number] ?? standCurve("scalar", [still[number]!], interval);
  if (
    interval.start >= interval.end ||
    (coordinates[coordinate] === null &&
    coordinates[opening] === null)
  )
    return null;
  const openCurve: IAutoMovieStagedCurve | null = coordinates[opening]!;
  const openBounds: readonly [number, number] | null = openCurve === null
    ? [still[opening]!, still[opening]!]
    : scalarHull(openCurve);
  const keptCurveInit: IAutoMovieStagedCurve | null = coordinates[coordinate]!;
  let keptBounds: readonly [number, number] | null = keptCurveInit === null
    ? [still[coordinate]!, still[coordinate]!]
    : scalarHull(keptCurveInit);
  const colBounds = (column: 1 | 2): readonly [number, number] | null => {
    if (openBounds === null || rows.length < 3) return null;
    return tableColumnHull(rows, 3, column, openBounds[0], openBounds[1]);
  };
  let kept: IAutoMovieStagedCurve = curveOf(coordinate);
  let isKept: boolean = true;
  let openingCurve: IAutoMovieStagedCurve | undefined;
  const sharedCrossings: Map<number, readonly Polynomial.IGridRoot[]> = new Map();
  for (
    const [column, least, most] of
    [
      [1, 0, Infinity],
      [2, -Infinity, 0],
    ] as const
  ) {
    if (keptBounds !== null) {
      const col = colBounds(column);
      if (col !== null) {
        const mag: number =
          Math.abs(keptBounds[0]) +
          Math.abs(keptBounds[1]) +
          Math.abs(col[0]) +
          Math.abs(col[1]) +
          Math.abs(near) +
          Math.abs(slack) +
          1;
        const margin: number = near + 32 * Number.EPSILON * mag;
        if (
          !AutoMovieGeometryMath.overflowsBinary64(margin) &&
          (column === 1
            ? keptBounds[0] >= col[1] + margin - slack
            : keptBounds[1] <= col[0] - margin + slack)
        )
          continue;
      }
    }
    openingCurve ??= curveOf(opening);
    const stop: IAutoMovieStagedCurve = followTable(
      openingCurve,
      rows.filter((_, index) => index % 3 === 0 || index % 3 === column),
      near,
      undefined,
      sharedCrossings,
    );
    const away: IAutoMovieStagedCurve = addCurves(kept, {
      ...stop,
      coefficients: stop.coefficients.map((one) => -one),
    });
    const stopped: IAutoMovieStagedCurve = keepRange(
      away,
      least,
      most,
      isRead,
      slack,
    );
    if (stopped === away) continue;
    kept = addCurves(stopped, stop);
    keptBounds = scalarHull(kept);
    isKept = false;
  }
  return isKept ? null : foldCurve(kept);
}

/** Conservative global `[min, max]` Bezier control hull of a non-repeating scalar curve, or `null`. */
function scalarHull(curve: IAutoMovieStagedCurve): readonly [number, number] | null {
  if (curve.repeats !== undefined) return null;
  const { times, coefficients, terminal } = curve;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const duration: number = times[piece + 1]! - times[piece]!;
    if (duration < 0) return null;
    const base: number = 4 * piece;
    const c0: number = coefficients[base]!;
    const c1: number = coefficients[base + 1]!;
    const c2: number = coefficients[base + 2]!;
    const c3: number = coefficients[base + 3]!;
    if (c1 === 0 && c2 === 0 && c3 === 0) {
      if (c0 < low) low = c0;
      if (c0 > high) high = c0;
      continue;
    }
    const { min, max } = Cubic.cubicHullBounds(
      Float64Array.of(0, c1, c2, c3),
      0,
      duration,
    );
    const lo: number = c0 + min;
    const hi: number = c0 + max;
    if (
      AutoMovieGeometryMath.overflowsBinary64(lo) ||
      AutoMovieGeometryMath.overflowsBinary64(hi)
    )
      return null;
    if (lo < low) low = lo;
    if (hi > high) high = hi;
  }
  if (terminal !== undefined) {
    const value: number = terminal[0]!;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return low <= high ? [low, high] : null;
}

/** Conservative `[min, max]` of a piecewise-linear table column over `[xMin, xMax]`. */
function tableColumnHull(
  rows: Float64Array,
  width: number,
  column: number,
  xMin: number,
  xMax: number,
): readonly [number, number] | null {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const x of [xMin, xMax]) {
    const line = rowPlane(rows, width, column, x);
    const origin: number = line.origin?.[0] ?? x;
    const value: number = line.base + line.slopes[0]! * (x - origin);
    if (AutoMovieGeometryMath.overflowsBinary64(value)) return null;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  for (
    let at: number = firstTableRow(rows, width, 0, xMin);
    at < rows.length && rows[at]! <= xMax;
    at += width
  ) {
    const value: number = rows[at + column]!;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return low <= high ? [low, high] : null;
}
