import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { compareSides } from "../staged-motion/compareSides";
import type { IFault } from "./IFault";
import { curveStretch } from "./curveStretch";
import { cutSeconds } from "./cutSeconds";
import { fillCells } from "./fillCells";

/**
 * Find where the rate of a coordinate or of a root is not the same on both sides of a knot.
 *
 * Within a piece a rate cannot jump. A root whose holder changes is stated in other axes from
 * there on, and a change of the holder may change its rate, so these two sides are not compared.
 *
 * @param own All pieces of the body, in order of time.
 * @param explained Whether something is stated for a second that can change the rate.
 */
export function jumpFaults(
  own: readonly IAutoMovieResolvedPieces[],
  { read, held, tolerance, unit, near }: IJumpProps,
  interval: IAutoMovieMotionInterval,
  explained: (second: number) => boolean,
): IFault[] {
  const parts: readonly IPart[] = own.flatMap(
    (one: IAutoMovieResolvedPieces): readonly IPart[] => {
      const [start, end]: readonly [number, number] = [
        Math.max(one.interval.start, interval.start),
        Math.min(one.interval.end, interval.end),
      ];
      const curve: IAutoMovieStagedCurve | number | null = read(one);
      if (curve === null || start >= end) return [];
      if (typeof curve === "number")
        return [{ start, end, holder: one.holder, coefficients: Float64Array.of(curve, 0, 0, 0) }];
      const cuts: readonly number[] = cutSeconds([curve], { start, end }, []);
      return cuts.slice(1).map((next: number, index: number): IPart => {
        const part: IAutoMovieMotionInterval = {
          start: cuts[index]!,
          end: next,
        };
        return {
          ...part,
          holder: one.holder,
          coefficients: curveStretch(curve, part)!.coefficients,
        };
      });
    },
  );
  return parts.slice(1).flatMap((
    right: IPart,
    index: number,
  ): readonly IFault[] => {
    const left: IPart = parts[index]!;
    const second: number = right.start;
    if (second - left.end > near || (held && left.holder !== right.holder))
      return [];
    const width: number = right.coefficients.length / 4;
    const apart = compareSides(
      width,
      { coefficients: left.coefficients, first: 0, seconds: left.end - left.start },
      { coefficients: turnedAlike(left, right), first: 0, seconds: right.end - right.start },
    );
    // The rate of an attitude is told in radians.
    const [rate, span] = [apart.rate, apart.rateSpan].map((
      one: number,
    ): number => (width === 4 ? AutoMovieGeometryMath.degrees(one) : one));
    if (rate! <= Math.max(span!, tolerance) || explained(second)) return [];
    const at: IAutoMovieMotionInterval = { start: second, end: second };
    const weight: number = rate! / (tolerance || 1);
    return [{ interval: at, worst: second, remains: { value: rate!, unit }, weight, cells: fillCells(at, (): number => weight) }];
  });
}

/** What is compared, and how far. */
interface IJumpProps {
  /** Its curve in the pieces of a body, one number where it rests, or `null` where nothing is said of it. */
  readonly read: (
    own: IAutoMovieResolvedPieces,
  ) => IAutoMovieStagedCurve | number | null;

  /** Whether its curves are stated in the axes of the holder. */
  readonly held: boolean;

  /** Greatest jump that counts as none, in `unit`. */
  readonly tolerance: number;

  /** Unit of the rate. */
  readonly unit: AutoMovieStagingUnit;

  /** Length of a gap between two pieces that counts as none, seconds. */
  readonly near: number;
}

/** One cubic for each component over a part of the time. */
interface IPart {
  readonly start: number;
  readonly end: number;
  readonly holder: number;
  readonly coefficients: Float64Array;
}

/** The later part with the sign of its attitude for which it goes on from the earlier one. */
function turnedAlike(left: IPart, right: IPart): Float64Array {
  if (right.coefficients.length !== 16) return right.coefficients;
  const along: number = [0, 4, 8, 12].reduce((
    sum: number,
    at: number,
  ): number =>
    sum + AutoMovieGeometryCubicPieceOperations.cubicValue(left.coefficients, at, left.end - left.start) * right.coefficients[at]!, 0);
  return along < 0
    ? right.coefficients.map((one: number): number => -one)
    : right.coefficients;
}
