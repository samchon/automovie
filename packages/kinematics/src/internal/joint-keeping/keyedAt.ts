import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { prepareKeyed } from "./prepareKeyed";

/**
 * Tell which coordinates a row of keys wants at a second, and what it wants of each.
 *
 * Only a keyed row states a value between keys. An intervening contact
 * solve reads the other paces separately to keep their movement intact.
 */
export function keyedAt(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  second: number,
): ReturnType<ReturnType<typeof prepareKeyed>["read"]> {
  return prepareKeyed(resolved, seconds).read(second, "measure");
}
