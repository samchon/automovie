import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/**
 * How far a prop may lie from what it touches, metres: a ball from the surface
 * that strikes it, or its arrival from the target it is thrown at.
 *
 * The action's own sourced distance, or the one within which the film counts any
 * contact site as met.
 */
export function touchTolerance(
  { defaults }: Pick<Reader.IAction, "defaults">,
  producer: "motion.impact" | "motion.flight",
  path: readonly string[],
): IAutoMovieResult<number, IAutoMovieCompilerFinding, null> {
  let tolerance: number | undefined;
  for (const { key, unit, source, value } of defaults) {
    if (key !== "contact.touch") continue;
    if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
      return motionFailure(producer, "service", key, "a sourced touch tolerance",
        "The contact distance has no measurement or derivation.", [...path, key]);
    if (unit !== "m" || typeof value !== "number" || value < 0)
      return motionFailure(producer, "range", key, "a nonnegative distance in metres",
        "The contact distance cannot be applied to the prop.", [...path, key]);
    if (tolerance !== undefined && tolerance !== value)
      return motionFailure(producer, "conflict", key, "one touch tolerance",
        "The action specifies different contact distances.", [...path, key]);
    tolerance = value;
  }
  return { success: true, value: tolerance ?? Film.FILM_SITE };
}
