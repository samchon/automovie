import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import { locateStatement } from "./locateStatement";
import { stagingFinding } from "./stagingFinding";

/**
 * Name each piece of a staging that no written part of the engine calculates.
 *
 * Each of these would change the motion. So it is played without them, and an author reads
 * what is missing from it. What only judges is not among them, because the report says of it
 * that it was not tested.
 *
 * None of them needs a change of the staging, because nothing that solves reads them.
 */
export function omitMissing(staging: IAutoMovieResolvedStaging): readonly IPasses.IFinding[] {
  // @todo The last row leaves this list when what two bodies do as they touch is called.
  const findings: IPasses.IFinding[] = [];
  const tell = (segments: readonly (string | number)[], value: string, what: string): void => {
    findings.push(
      stagingFinding({
        kind: "uncalculated",
        segments,
        value,
        expected: "A staging whose every part is calculated",
        reason: `${what} would change the motion, and the engine does not calculate it yet. The motion is played without it.`,
        fix: "Nothing is wrong with the statement. State the movement that it should give, if the motion needs it now.",
      }),
    );
  };

  for (const { statement, address } of staging.statements) {
    const what: string | null = missingOf(statement);
    if (what !== null) tell(locateStatement(staging.staging.statements, address), statement.type, what);
  }
  return findings;
}

/** What of a statement has no computation yet, or `null`. */
function missingOf(statement: IAutoMovieResolvedStatement["statement"]): string | null {
  switch (statement.type) {
    case "meeting":
      return statement.law.type === "pass" || statement.law.type === "clear" ? null : "What two bodies do when they touch";
    // The values of a manner, its seed and its shifts in place and time stand in the numbers that
    // were read, and its draw is laid with the additions.
    case "manner":
      return null;
    // The report judges it, and one that is required is named there when it is missed.
    case "condition":
      return null;
    case "addition":
    case "base":
    case "cut":
    case "goal":
    case "influence":
    case "instant":
    case "keys":
    case "lock":
    case "path":
    case "relation":
    case "replace":
    case "shape":
      return null;
  }
}
