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
  // @todo Every row leaves this list when its part is called: loose parts, influences,
  // changes, events, choices that times decide, and the search of a way around.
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

  staging.bodies.forEach((body, index): void => {
    if ((body.rig.rig.loose ?? []).length > 0) tell(["bodies", index, "rig"], body.id, "A part that moves by itself");
  });
  if (staging.staging.clearance !== null && countSolidLinks(staging) > 1)
    tell(["clearance"], staging.staging.id, "A way around what comes too near");
  for (const resolved of staging.statements) {
    const { statement, address, cuts } = resolved;
    const segments: readonly (string | number)[] = locateStatement(staging.staging.statements, address);
    const what: string | null = missingOf(resolved);
    if (what !== null) tell(segments, statement.type, what);
    if (statement.type === "path" && cuts.length > 0) tell(segments, statement.type, "The place on a way at which a group is called off");
  }
  for (const choice of staging.choices)
    tell(locateStatement(staging.staging.statements, choice.address), "choice", "A choice that is made while the staging runs");
  for (const cycle of staging.cycles)
    tell(locateStatement(staging.staging.statements, cycle.address), "cycle", "A cycle whose number of passes follows from its times");
  return findings;
}

/** What of a statement has no computation yet, or `null`. */
function missingOf(resolved: IAutoMovieResolvedStatement): string | null {
  const statement: IAutoMovieResolvedStatement["statement"] = resolved.statement;
  switch (statement.type) {
    case "influence":
      return "A force or a field from outside";
    case "lock":
      return statement.while === undefined ? null : "A lock that waits for a predicate";
    case "replace":
    case "cut":
    case "shape":
      return "A change of a body";
    case "instant":
      return statement.at?.type === "event" ? "A moment that waits for an event" : null;
    case "meeting":
      if (statement.law.type === "pass") return null;
      return statement.law.type === "clear" ? "A way around what comes too near" : "What two bodies do when they touch";
    case "path":
      return isUndivided(resolved) ? "A rate that several coordinates share without stated parts" : null;
    // The values of a manner, its seed and its shifts in place and time stand in the numbers that
    // were read, and its draw is laid with the additions.
    case "manner":
      return null;
    // The report judges it, and one that is required is named there when it is missed.
    case "condition":
      return null;
    case "addition":
    case "base":
    case "goal":
    case "keys":
    case "relation":
      return null;
  }
}

/** Whether a rate is stated for several coordinates and no part of it for each. */
function isUndivided({ statement, coordinates }: IAutoMovieResolvedStatement): boolean {
  return statement.type === "path" && statement.course.type === "rate" && coordinates[0]!.coordinates.length > 1 && coordinates[0]!.shares === null;
}

/** How many links have a solid, over all bodies. */
function countSolidLinks(staging: IAutoMovieResolvedStaging): number {
  return staging.bodies.flatMap(({ rig }) => rig.rig.links.filter(({ solids }) => solids.length > 0)).length;
}
