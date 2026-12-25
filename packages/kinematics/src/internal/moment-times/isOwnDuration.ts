import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { isSameStatement } from "./isSameStatement";

/**
 * Whether a duration is stated by whoever owns its later moment, or by a limit.
 *
 * Such a bound may give way within the tolerance, and a moment waits for the earlier
 * one along it. Any other bound is one that the staging itself needs, such as an end
 * after its begin.
 */
export function isOwnDuration(
  moments: readonly IAutoMovieResolvedMoment[],
  { limit, statement, to }: IAutoMovieResolvedDuration,
): boolean {
  const owner: IAutoMovieStagingAddress | null = moments[to].statement;
  return limit !== null || owner === null || isSameStatement(statement, owner);
}
