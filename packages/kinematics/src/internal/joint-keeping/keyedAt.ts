import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { prepareKeyed } from "./prepareKeyed";

/**
 * Tell which coordinates a row of keys wants at a second, and what it wants of each.
 *
 * A single coordinate follows its keyed, even or eased way between keys.
 * An intervening solve reads its value and rate without restarting that way.
 */
export function keyedAt(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  second: number,
): ReturnType<ReturnType<typeof prepareKeyed>["read"]> {
  return prepareKeyed(resolved, seconds).read(second);
}
