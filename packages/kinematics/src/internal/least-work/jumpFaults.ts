import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import { compareSides } from "../staged-motion/compareSides";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IPartFaults } from "./IPartFaults";
import type { KeptPart } from "./KeptPart";
import { curveStretch } from "./curveStretch";
import { cutSeconds } from "./cutSeconds";
import { fillCells } from "./fillCells";
import { testParts } from "./testParts";

/**
 * Find where the rate of a coordinate or of a root is not the same on both sides of a knot.
 *
 * Within a piece a rate cannot jump. One whose ends name one instant is no time in which it could change, so
 * what lies on both sides of that is compared. A root whose holder changes is stated in other axes from
 * there on, and a change of the holder may change its rate, so these two sides are not compared.
 *
 * @param own All pieces of the body, in order of time.
 * @param explained Whether something is stated for a second that can change the rate.
 * @param kept Gives what the last look found between the two knots beside one. Absent, all are compared.
 */
export function jumpFaults(
  own: readonly IAutoMovieResolvedPieces[],
  { read, held, tolerance, unit, near }: IJumpProps,
  interval: IAutoMovieMotionInterval,
  explained: (second: number) => boolean,
  kept: KeptPart = () => null,
): IFaults {
  const parts: readonly IPart[] = own.flatMap(
    (one: IAutoMovieResolvedPieces): readonly IPart[] => {
      const [start, end]: readonly [number, number] = [
        Math.max(one.interval.start, interval.start),
        Math.min(one.interval.end, interval.end),
      ];
      const curve: IAutoMovieStagedCurve | number | null = read(one);
      if (curve === null || start >= end) return [];
      if (typeof curve === "number")
        return [{ start, end, holder: one.holder, coefficients: () => Float64Array.of(curve, 0, 0, 0) }];
      const cuts: readonly number[] = cutSeconds([curve], { start, end }, []);
      return cuts.slice(1).flatMap((
        next: number,
        index: number,
      ): readonly IPart[] => {
        const part: IAutoMovieMotionInterval = {
          start: cuts[index]!,
          end: next,
        };
        if (isOneSecond(part.start, part.end)) return [];
        let known: Float64Array | undefined;
        return [{
          ...part,
          holder: one.holder,
          coefficients: () => (known ??= curveStretch(curve, part)!.coefficients),
        }];
      });
    },
  );
  const seams: readonly ISeam[] = parts.slice(1).map(
    (right: IPart, index: number): ISeam => {
      const left: IPart = parts[index]!;
      return { start: left.start, end: right.end, left, right };
    },
  );
  const tested: readonly IPartFaults[] = testParts(seams, kept, (
    { left, right }: ISeam,
  ) =>
    ({ missing: null, faults: faultsBetween(left, right) }));
  return {
    missing: null,
    faults: tested.flatMap(
      ({ faults }: IPartFaults): readonly IFault[] => faults,
    ),
    parts: tested,
  };

  function faultsBetween(left: IPart, right: IPart): readonly IFault[] {
    const second: number = right.start;
    if (second - left.end > near || (held && left.holder !== right.holder))
      return [];
    const [before, behind]: readonly [Float64Array, Float64Array] = [
      left.coefficients(),
      right.coefficients(),
    ];
    const width: number = behind.length / 4;
    const apart = compareSides(
      width,
      { coefficients: before, first: 0, seconds: left.end - left.start },
      { coefficients: behind, first: 0, seconds: right.end - right.start },
    );
    // The rate of an attitude is told in radians.
    const [rate, span] = [apart.rate, apart.rateSpan].map((
      one: number,
    ): number => (width === 4 ? AutoMovieGeometryMath.degrees(one) : one));
    if (rate! <= Math.max(span!, tolerance) || explained(second)) return [];
    const at: IAutoMovieMotionInterval = { start: second, end: second };
    const weight: number = rate! / (tolerance || 1);
    return [
      {
        interval: at,
        worst: second,
        remains: { value: rate!, unit },
        weight,
        cells: fillCells(at, (): number => weight),
      },
    ];
  }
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
  readonly coefficients: () => Float64Array;
}

/** Both parts beside one knot. */
interface ISeam extends IAutoMovieMotionInterval {
  readonly left: IPart;
  readonly right: IPart;
}
