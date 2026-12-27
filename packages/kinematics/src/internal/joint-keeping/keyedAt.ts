import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { prepareKeyed } from "./prepareKeyed";

/**
 * Tell which coordinates a row of keys wants at a second, and what it wants of each.
 *
 * It is a key's own second, or any second between two keys of a keyed pace. Between the keys
 * of another pace nothing is wanted, because the pace alone leads there. Between keyed ones
 * the value and its rate are those of the way by which the row is measured. A solve may start there.
 */
export function keyedAt(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  second: number,
): ReturnType<ReturnType<typeof prepareKeyed>["read"]> {
  return prepareKeyed(resolved, seconds).read(second);
}
