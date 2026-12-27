import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { prepareActivity } from "./prepareActivity";

/**
 * Numbers of the relations, couplings and wishes that hold at a second.
 *
 * Both ends of an interval belong to it. So a pose where one statement ends and the next
 * one begins serves both, and nothing jumps there. A row of keys is listed where it wants a
 * value and not where its pace alone leads. A base is no wish and a condition is only
 * judged, so neither is listed.
 */
export function activeAt(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
): Int32Array {
  return prepareActivity(staging, seconds).at(second);
}
