import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { muteStatement } from "./muteStatement";

/**
 * A staging as it would be if some of its statements did not exist.
 *
 * Every other statement and every moment keeps its number.
 */
export function silenceStatements(
  staging: IAutoMovieResolvedStaging,
  silent: ReadonlySet<number>,
): IAutoMovieResolvedStaging {
  if (silent.size === 0) return staging;
  return {
    ...staging,
    statements: staging.statements.map((one, number) =>
      silent.has(number) ? muteStatement(one) : one,
    ),
  };
}
