import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { activeAt } from "../frame-moving/activeAt";

/**
 * List the goals and the rows of keys that count at a second.
 *
 * The strongest comes first, and among equal ones the first that is stated.
 */
export function wishesAt(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
): readonly IAutoMovieResolvedStatement[] {
  return [...activeAt(staging, seconds, second)]
    .map((number) => staging.statements[number]!)
    .filter(({ statement }) => statement.type === "goal" || statement.type === "keys")
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
}
