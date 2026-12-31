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
  /** Record effective indices in declaration order for the reading pass. */
  muted?: number[],
): IAutoMovieResolvedStaging {
  if (silent.size === 0) return staging;
  let statements: IAutoMovieResolvedStaging["statements"][number][] | undefined;
  for (let index = 0; index < staging.statements.length; ++index) {
    if (!silent.has(index)) continue;
    statements ??= staging.statements.slice();
    statements[index] = muteStatement(staging.statements[index]!);
    muted?.push(index);
  }
  return statements === undefined ? staging : { ...staging, statements };
}
