import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { curveEnd } from "../staged-motion/curveEnd";
import { holdsAt } from "../staged-motion/holdsAt";

/** A shift contributes only on its own side of its first and last knots. */
export function coversShift(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): boolean {
  return holdsAt(
    { start: curve.times[0]!, end: curveEnd(curve) },
    second,
    side,
  );
}
