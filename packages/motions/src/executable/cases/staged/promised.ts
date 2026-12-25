import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMovieStagingBound,
  IAutoMovieStagingCondition,
  IAutoMovieStagingInterval,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";

import { stated } from "../../../internal/statement/stated";
import { windowOf } from "../../../internal/statement/windowOf";

/**
 * A promise of a case: a measure lies within bounds, else the staging fails.
 *
 * It moves nothing.
 *
 * @param tolerance How far beyond a bound still counts, in the unit of the measure. Required
 *   for a measure in neither metres nor degrees.
 */
export function promised(
  id: string,
  location: IAutoMovieCompilerLocation | undefined,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  measure: IAutoMovieStagingMeasure,
  within: IAutoMovieStagingBound,
  tolerance?: number,
): IAutoMovieStagingCondition {
  return { type: "condition", id, location, when: windowOf(when), that: stated({ type: "within" as const, measure, within, tolerance }), required: true };
}
