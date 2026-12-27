import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import { askRange } from "../statement-measuring/askRange";
import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { cubicDerivative } from "./cubicDerivative";
import { cubicFaults } from "./cubicFaults";
import { cutSeconds } from "./cutSeconds";
import { joinFaults } from "./joinFaults";
import { jointStretches } from "./jointStretches";
import { readCoordinate } from "./readCoordinate";
import { restartCubic } from "./restartCubic";
import { sumCubics } from "./sumCubics";

/**
 * Find where a coordinate, or the sum of a share, or the rate of either is not between two
 * bounds.
 *
 * It is one cubic in each piece, and so is each bound. So their difference is one, and the
 * answer is exact.
 */
export function valueFaults(
  { staging, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "pieces">,
  use: IAutoMovieResolvedCoordinateUse,
  { least, most, order, tolerance, unit, side }: IAskedValue,
  interval: IAutoMovieMotionInterval,
): IFault[] {
  const near: Pick<ICubicBounds, "tolerance" | "scale" | "unit"> = {
    tolerance,
    scale: tolerance > 0 ? tolerance : 1,
    unit,
  };
  if (interval.start === interval.end) {
    const read = readCoordinate(staging, pieces, use, interval.start, side);
    const asked = askRange({ least, most }, interval.start, side);
    return cubicFaults(
      Float64Array.of(order === 0 ? read.value : read.rate, 0, 0, 0),
      interval.start,
      0,
      { ...near, least: asked.least, most: asked.most },
    );
  }

  const parts: readonly number[] = Array.from(use.coordinates);
  const ones: readonly number[] = parts.map((): number => 1);
  const faults: IFault[] = jointStretches(pieces, use.body, parts, interval).flatMap(
    ({ start, seconds, curves }: IJointStretch): IFault[] => {
      const whole: Float64Array = sumCubics(curves, ones, 0);
      const cuts: readonly number[] = cutSeconds(
        [],
        { start, end: start + seconds },
        [...(least?.cuts ?? []), ...(most?.cuts ?? [])],
      );
      return cuts.slice(1).flatMap((end: number, index: number): IFault[] => {
        const from: number = cuts[index]!;
        const curve: Float64Array = restartCubic(whole, from - start);
        const own: Float64Array = cubicDerivative(curve, order);
        const beyond = (bound: IMeasureBound | null, sign: 1 | -1): IFault[] => {
          if (bound === null) return [];
          const other: Float64Array = bound.from(from);
          return cubicFaults(
            sumCubics([own, other], [1, -1], 0),
            from,
            end - from,
            {
              ...near,
              least: sign < 0 ? 0 : -Infinity,
              most: sign < 0 ? Infinity : 0,
            },
            undefined, { curve, order, bound: other },
          );
        };
        return [...beyond(least, -1), ...beyond(most, 1)];
      });
    },
  );
  return joinFaults(
    faults.sort(
      (a: IFault, b: IFault): number => a.interval.start - b.interval.start,
    ),
  );
}

/** What is asked of a coordinate. */
interface IAskedValue extends IMeasureBounds {
  /** Whether its value or its rate per second is asked. */
  readonly order: 0 | 1;

  /** How far beyond the bounds still counts, in `unit`. */
  readonly tolerance: number;

  /** Unit of what is asked. */
  readonly unit: AutoMovieStagingUnit;

  /** Side from which a time without length is read. */
  readonly side: AutoMovieCompilerSide;
}
