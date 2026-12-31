import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { withPoseScratch } from "../pose-solve/withPoseScratch";
import type { ISplinePoint } from "./ISplinePoint";
import type { ISplineRow } from "./ISplineRow";
import type { IWayPart } from "./IWayPart";
import { fitShortHermite } from "./fitShortHermite";
import { solveSplineRows } from "./solveSplineRows";

/**
 * The cubic spline through values at given parameters, with a second derivative that does
 * not jump.
 *
 * Of all curves through these values, with these slopes, it has the least integral of the
 * squared second derivative. At an end with nothing stated the second derivative is 0. A
 * slope that is stated between two ends, and a bend beside the slope of an end, take one
 * more knot in the next interval, whose value is free. An interval with a value and a slope
 * at both ends is already determined, so it takes none, and the second derivative may jump
 * at such a point.
 *
 * @param work Charged the solve and the numbers of the pieces before each.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): cubic spline linear system for interior continuity and endpoint conditions.
 */
export function fitSpline(
  points: readonly ISplinePoint[],
  tolerance?: number,
  work?: IAutoMovieWorkObserver,
): IWayPart {
  const width: number = points[0]!.value.length;
  const end: number = points.length - 1;
  // Where a knot is added, and at which stated slopes the second derivative goes on.
  const added: number[] = points.slice(1).map(() => 0);
  const smooth: boolean[] = points.map(({ slope }) => slope === null);
  points.forEach(({ slope, bend, hard }, index) => {
    if (index === 0 || index === end) {
      if (slope && bend) ++added[index === 0 ? 0 : end - 1]!;
      return;
    }
    if (!slope || hard) return;
    const beside: number | null = !points[index + 1]!.slope
      ? index
      : !points[index - 1]!.slope
        ? index - 1
        : null;
    if (beside === null) return;
    ++added[beside]!;
    smooth[index] = true;
  });

  interface IKnot {
    readonly at: number;
    readonly point: number | null;
    readonly value: readonly number[] | number;
    readonly slope: readonly number[] | number;
  }
  const knots: IKnot[] = [];
  let count: number = 0;
  points.forEach((point, index) => {
    knots.push({ at: point.at, point: index, value: point.value, slope: point.slope ?? count++ });
    const next: ISplinePoint | undefined = points[index + 1];
    for (let one: number = 1; next && one <= added[index]!; ++one)
      knots.push({ at: point.at + ((next.at - point.at) * one) / (added[index]! + 1), point: null, value: count++, slope: count++ });
  });

  const rows: ISplineRow[] = [];
  for (let index = 1; index < knots.length; ++index) {
    const left = knots[index - 1]!;
    const right = knots[index]!;
    const span = right.at - left.at;
    // A free slope needs the bend equations, including for an attitude.
    if (span <= 0 || (span * span === 0 &&
        (typeof left.slope === "number" || typeof right.slope === "number")))
      return { unresolved: true, times: [], coefficients: [] };
  }
  const add = (
    row: ISplineRow,
    unknown: readonly number[] | number,
    factor: number,
  ): void => {
    if (typeof unknown === "number")
      row.factors.set(unknown, (row.factors.get(unknown) ?? 0) + factor);
    else row.right = row.right.map((value, c) => value - factor * unknown[c]!);
  };
  /** Second derivative at one end of the interval behind a knot, times a factor. */
  const addBend = (
    row: ISplineRow,
    interval: number,
    side: "begin" | "end",
    factor: number,
  ): void => {
    const [from, to] = [knots[interval]!, knots[interval + 1]!];
    const length: number = to.at - from.at;
    const sign: number = side === "begin" ? factor : -factor;
    add(row, to.value, (6 * sign) / (length * length));
    add(row, from.value, (-6 * sign) / (length * length));
    add(row, from.slope, ((side === "begin" ? -4 : -2) * sign) / length);
    add(row, to.slope, ((side === "begin" ? -2 : -4) * sign) / length);
  };
  knots.forEach(({ point }, index) => {
    const row: ISplineRow = {
      factors: new Map(),
      right: new Array<number>(width).fill(0),
    };
    if (index === 0 || index === knots.length - 1) {
      const { slope, bend } = points[point!]!;
      if (slope && !bend) return;
      const interval: number = index === 0 ? 0 : index - 1;
      const length: number = knots[interval + 1]!.at - knots[interval]!.at;
      if (bend) row.right = bend.map((value) => value * length);
      addBend(row, interval, index === 0 ? "begin" : "end", length);
    } else {
      if (point !== null && !smooth[point]) return;
      const length: number = Math.min(
        knots[index]!.at - knots[index - 1]!.at,
        knots[index + 1]!.at - knots[index]!.at,
      );
      addBend(row, index - 1, "end", length);
      addBend(row, index, "begin", -length);
    }
    rows.push(row);
  });
  // Three neighbouring knots stand in a row, with at most two unknowns each.
  const solved: readonly (readonly number[])[] = solveSplineRows(rows, 6, work);
  const read = (value: readonly number[] | number): readonly number[] => (typeof value === "number"
    ? solved[value]!
    : value);

  const size: number = 4 * width * (knots.length - 1);
  work?.debit("operations", size);
  return withPoseScratch(work, (allocate): IWayPart => {
    const coefficients: Float64Array = allocate(size);
    let split: Map<number, IWayPart> | undefined;
    for (let piece: number = 0; piece < knots.length - 1; ++piece) {
      const [from, to] = [knots[piece]!, knots[piece + 1]!];
      const span = to.at - from.at;
      let splitNeeded = false;
      for (let c: number = 0; c < width; ++c) {
        if (splitNeeded) break;
        const offset: number = 4 * (width * piece + c);
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          coefficients, offset, span,
          read(from.value)[c]!, read(from.slope)[c]!, read(to.value)[c]!, read(to.slope)[c]!,
        );
        // Keep acceleration representable as well as the coefficients themselves.
        splitNeeded = AutoMovieGeometryMath.overflowsBinary64(6 * coefficients[offset + 3]!) ||
          AutoMovieGeometryMath.overflowsBinary64(2 * coefficients[offset + 2]!);
      }
      if (splitNeeded) {
        if (tolerance === undefined) return { unresolved: true, times: [], coefficients: [] };
        const part = fitShortHermite(
          from.at, to.at, read(from.value), read(from.slope), read(to.value), read(to.slope), tolerance, work,
        );
        if (!part) return { unresolved: true, times: [], coefficients: [] };
        (split ??= new Map()).set(piece, part);
      }
    }
    if (split) {
      const times: number[] = [knots[0]!.at];
      const joined: number[] = [];
      for (let piece: number = 0; piece < knots.length - 1; ++piece) {
        const part = split.get(piece);
        if (part) {
          times.push(...part.times.slice(1));
          joined.push(...part.coefficients);
        } else {
          times.push(knots[piece + 1]!.at);
          joined.push(...coefficients.subarray(piece * 4 * width, (piece + 1) * 4 * width));
        }
      }
      return { times, coefficients: joined, splitBend: true };
    }
    return {
      times: knots.map((knot) => knot.at),
      coefficients: [...coefficients],
    };
  });
}
