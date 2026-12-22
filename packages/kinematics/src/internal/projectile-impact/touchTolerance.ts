import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/**
 * How far a striking surface may lie from the ball that it touches, metres.
 *
 * The action's own sourced distance, or the one within which the film counts any
 * contact site as met.
 */
export function touchTolerance(
  { defaults }: Pick<Reader.IAction, "defaults">,
): IAutoMovieResult<number, IAutoMovieCompilerFinding, null> {
  let tolerance: number | undefined;
  for (const { key, unit, source, value } of defaults) {
    if (key !== "contact.touch") continue;
    if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
      return motionFailure("motion.impact", "service", key, "a sourced touch tolerance",
        "The contact distance has no measurement or derivation.", [key]);
    if (unit !== "m" || typeof value !== "number" || value < 0)
      return motionFailure("motion.impact", "range", key, "a nonnegative distance in metres",
        "The contact distance cannot be applied to the sphere.", [key]);
    if (tolerance !== undefined && tolerance !== value)
      return motionFailure("motion.impact", "conflict", key, "one touch tolerance",
        "The action specifies different contact distances.", [key]);
    tolerance = value;
  }
  return { success: true, value: tolerance ?? Film.FILM_SITE };
}
