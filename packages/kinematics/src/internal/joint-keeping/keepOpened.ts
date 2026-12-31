import {
  AutoMovieGeometryCubicPieceOperations,
  type AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { addCurves } from "../least-work/addCurves";
import { curveStretch } from "../least-work/curveStretch";
import { firstTableRow } from "../least-work/firstTableRow";
import { foldCurve } from "../least-work/foldCurve";
import { followTable } from "../least-work/followTable";
import { isInsideTable } from "../least-work/isInsideTable";
import { isolateTableBorders } from "../least-work/isolateTableBorders";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { scalePieces } from "../motion-addition/scalePieces";
import { rowPlane } from "../staging-reporting/rowPlane";
import { keepRange } from "./keepRange";

const { cubicHullBounds } = AutoMovieGeometryCubicPieceOperations;
const { overflowsBinary64 } = AutoMovieGeometryMath;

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
  const needsColumnGlobal = (
    column: 1 | 2,
    bounds: readonly [number, number] | null,
  ): boolean => {
    if (bounds === null) return true;
    const col = colBounds(column);
    if (col === null) return true;
    const mag: number =
      Math.abs(bounds[0]) +
      Math.abs(bounds[1]) +
      Math.abs(col[0]) +
      Math.abs(col[1]) +
      Math.abs(near) +
      Math.abs(slack) +
      1;
    const margin: number = near + 32 * Number.EPSILON * mag;
    if (overflowsBinary64(margin)) return true;
    return column === 1
      ? bounds[0] < col[1] + margin - slack
      : bounds[1] > col[0] - margin + slack;
  };
  let needLeast: boolean = needsColumnGlobal(1, keptBounds);
  let initialNeedMost: boolean = needsColumnGlobal(2, keptBounds);
  if (!needLeast && !initialNeedMost) return null;

  let kept: IAutoMovieStagedCurve = curveOf(coordinate);
  let isKept: boolean = true;
  const openingCurve: IAutoMovieStagedCurve = curveOf(opening);

  // Piece-local Bezier-hull check over merged knots: a joint moving in phase with its
  // opener often fails the whole-interval global box yet stays strictly inside its stop
  // on every individual piece, avoiding all table-crossing root isolations.
  const needsColumnLocal = (
    column: 1 | 2,
    currentKept: IAutoMovieStagedCurve,
    bounds: readonly [number, number] | null,
  ): boolean => {
    if (!needsColumnGlobal(column, bounds)) return false;
    if (
      rows.length < 3 ||
      openingCurve.repeats !== undefined ||
      currentKept.repeats !== undefined
    )
      return true;
    if (currentKept.terminal !== undefined || openingCurve.terminal !== undefined) {
      const openVal: number =
        openingCurve.terminal !== undefined
          ? openingCurve.terminal[0]!
          : curveStretch(openingCurve, { start: interval.end, end: interval.end })!.coefficients[0]!;
      const keptVal: number =
        currentKept.terminal !== undefined
          ? currentKept.terminal[0]!
          : curveStretch(currentKept, { start: interval.end, end: interval.end })!.coefficients[0]!;
      const line = rowPlane(rows, 3, column, openVal);
      const origin: number = line.origin?.[0] ?? openVal;
      const stopVal: number = line.base + line.slopes[0]! * (openVal - origin);
      const mag: number = Math.abs(keptVal) + Math.abs(stopVal) + Math.abs(near) + Math.abs(slack) + 1;
      const pad: number = 64 * Number.EPSILON * mag;
      if (overflowsBinary64(stopVal) || overflowsBinary64(pad)) return true;
      if (
        column === 1
          ? keptVal - stopVal <= near - slack + pad
          : keptVal - stopVal >= slack - near - pad
      )
        return true;
    }
    const seconds: readonly number[] = [
      ...new Set([
        interval.start,
        interval.end,
        ...listCurveKnots(openingCurve, interval.start, interval.end),
        ...listCurveKnots(currentKept, interval.start, interval.end),
      ]),
    ].sort((a, b) => a - b);
    const colBound =
      column === 1
        ? { least: near - slack, most: Infinity, tolerance: 0, scale: 1, unit: "deg" as const }
        : { least: -Infinity, most: slack - near, tolerance: 0, scale: 1, unit: "deg" as const };
    for (let i: number = 1; i < seconds.length; ++i) {
      const start: number = seconds[i - 1]!;
      const end: number = seconds[i]!;
      const duration: number = end - start;
      if (duration <= 0) continue;
      const ownStretch = curveStretch(currentKept, { start, end: start });
      const openStretch = curveStretch(openingCurve, { start, end: start });
      if (ownStretch === null || openStretch === null) return true;
      if (
        !isInsideTable(
          {
            start,
            seconds: duration,
            curves: [ownStretch.coefficients, openStretch.coefficients],
          },
          rows,
          3,
          column,
          colBound,
        )
      )
        return true;
    }
    return false;
  };

  if (needLeast) needLeast = needsColumnLocal(1, kept, keptBounds);
  if (initialNeedMost) initialNeedMost = needsColumnLocal(2, kept, keptBounds);
  if (!needLeast && !initialNeedMost) return null;

  // Prepare immutable opening-row crossings once here when both bounds need table following.
  let preparedCrossings: readonly (readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[])[] | undefined =
    needLeast && initialNeedMost
      ? prepareOpeningCrossings(openingCurve, rows)
      : undefined;

  for (
    const [column, least, most] of
    [
      [1, 0, Infinity],
      [2, -Infinity, 0],
    ] as const
  ) {
    if (column === 1 ? !needLeast : !needsColumnLocal(2, kept, keptBounds)) continue;
    const stop: IAutoMovieStagedCurve = followTable(
      openingCurve,
      rows.filter((_, index) => index % 3 === 0 || index % 3 === column),
      near,
      undefined,
      preparedCrossings,
    );
    const away: IAutoMovieStagedCurve = addCurves(kept, scalePieces(stop, -1));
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
    // Column 1 clamped `kept`; if column 2 now also needs following and wasn't prepared, compute directly.
    if (column === 1 && preparedCrossings === undefined && needsColumnLocal(2, kept, keptBounds))
      preparedCrossings = undefined;
  }
  return isKept ? null : foldCurve(kept);
}

/** Isolate every opening-curve crossing with the key column of a 3-column table once, immutably. */
function prepareOpeningCrossings(
  leader: IAutoMovieStagedCurve,
  rows: Float64Array,
): readonly (readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[])[] {
  const seconds: readonly number[] = [
    ...new Set(listCurveKnots(leader, -Infinity, Infinity)),
  ].sort((a, b) => a - b);
  const perPiece: (readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[])[] = [];
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const start: number = seconds[piece - 1]!;
    const end: number = seconds[piece]!;
    const own: Float64Array = curveStretch(leader, { start, end: start })!.coefficients;
    perPiece.push(isolateTableBorders(own, end - start, rows, 3));
  }
  return perPiece;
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
    const { min, max } = cubicHullBounds(
      Float64Array.of(0, c1, c2, c3),
      0,
      duration,
    );
    const lo: number = c0 + min;
    const hi: number = c0 + max;
    if (
      overflowsBinary64(lo) ||
      overflowsBinary64(hi)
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
    if (overflowsBinary64(value)) return null;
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
