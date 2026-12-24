import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { muteStatement } from "./muteStatement";
import { plainStaging } from "./plainStaging";

/**
 * A staging as it would be if some of its statements did not exist.
 *
 * Every other statement and every moment keeps its number. A frame that leaves out nothing else
 * than these statements is an ordinary one here, because the staging is without them already.
 */
export function silenceStatements(
  staging: IAutoMovieResolvedStaging,
  silent: ReadonlySet<number>,
): IAutoMovieResolvedStaging {
  const muted: IAutoMovieResolvedStaging =
    silent.size === 0
      ? staging
      : {
          ...staging,
          statements: staging.statements.map(
            (one, number) => (silent.has(number) ? muteStatement(one) : one),
          ),
        };
  // A frame without a list of statements asks for the bases alone, which is another movement than this one.
  return plainStaging(
    muted,
    ({ rule, statements }) => rule.without !== undefined && statements.every((
      number,
    ) => silent.has(number)),
  );
}
