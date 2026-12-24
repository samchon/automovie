import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "../least-work/ICurveKnot";
import { fitCurve } from "../least-work/fitCurve";

/**
 * Write a movement as cubics within a tolerance, or within the least multiple of it that they
 * can keep, or say what is missing.
 *
 * @param seconds Both ends and the seconds between them at which the movement has a knot, rising.
 */
export function fitClosest(
  kind: IAutoMovieStagedCurve["kind"],
  read: (second: number, side: AutoMovieCompilerSide) => ICurveKnot | string,
  seconds: readonly number[],
  tolerance: number,
  shortest: number,
): IClosest | string {
  let missing: string | null = null;
  let last: string = "";
  const look = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ICurveKnot | string => {
    const found: ICurveKnot | string = read(second, side);
    if (typeof found === "string") missing = found;
    return found;
  };
  for (
    let round: number = 0, allowed: number = tolerance;
    round < DOUBLINGS;
    ++round, allowed *= 2
  ) {
    const curve: IAutoMovieStagedCurve | string = fitCurve(
      kind,
      look,
      seconds,
      allowed,
      shortest,
    );
    if (typeof curve !== "string") return { curve, tolerance: allowed };
    if (missing !== null) return missing;
    last = curve;
  }
  return last;
}

/** Doublings of a tolerance after which every movement without a gap is met. */
const DOUBLINGS: number = 64;

/** A curve with the tolerance within which it follows its movement. */
interface IClosest {
  readonly curve: IAutoMovieStagedCurve;
  readonly tolerance: number;
}
