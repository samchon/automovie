import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { missingBody } from "../motion-measuring/missingBody";

/**
 * From which side a single moment is read.
 *
 * It is the state before what happens at that moment, so the left one. At the begin of the
 * motion or of a body there is none yet, and the right one counts.
 */
export function momentSide(
  motion: IAutoMovieStagedMotion,
  bodies: readonly number[],
  second: number,
): AutoMovieCompilerSide {
  if (second <= motion.interval.start) return "right";
  const begins = (number: number): boolean =>
    missingBody(motion.bodies[number]!, second, "left") !== null &&
      missingBody(motion.bodies[number]!, second, "right") === null;
  return bodies.some(begins) ? "right" : "left";
}
