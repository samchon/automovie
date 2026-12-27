import type { IAutoMovieStagingHeld } from "@automovie/interface";

import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";

/**
 * List what the solves have found to stand against a statement, in order of time.
 *
 * It gives reasons and no outcomes, because only the finished motion says what was reached.
 * A solve that was stopped by its number of rounds has proven nothing, so it names nobody.
 */
export function collectHeld(
  knots: readonly ISolvedKnot[],
): readonly IAutoMovieStagingHeld[] {
  return knots
    .flatMap(({ second, parts }) =>
      parts.flatMap(({ answers, stopped }) =>
        answers.flatMap((
          { statement, part, outcome, together },
        ): readonly IAutoMovieStagingHeld[] => {
          if (statement === -1 || stopped === "rounds") return [];
          if (outcome.type === "impossible")
            return [{
              statement, part, second, type: "impossible", reason: outcome.reason, against: outcome.against,
              ...(!together && { remains: outcome.remains }),
            }];
          return outcome.type === "nearest"
            ? [{ statement, part, second, type: "nearest", reason: null, against: outcome.against }]
            : [];
        }),
      ),
    )
    .sort((a, b) => a.second - b.second || a.statement - b.statement);
}
