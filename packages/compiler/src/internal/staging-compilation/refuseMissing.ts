import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { locateStatement } from "./locateStatement";
import { stagingFinding } from "./stagingFinding";

/**
 * Find what a staging states and no written part of the engine could play.
 *
 * What only judges is not among it, because the report says of it that it was not tested.
 * Each of these would change the motion, so a compilation without it would be another film
 * than the declared one.
 */
export function refuseMissing(
  staging: IAutoMovieResolvedStaging,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  // @todo Every row leaves this list when its part is called: loose parts, influences,
  // additions, changes, manners, events, choices that times decide, and stated values.
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const refuse = (segments: readonly (string | number)[], value: string, what: string): void => {
    errors.push(
      stagingFinding({
        kind: "unsupported",
        segments,
        value,
        expected: "A staging whose every part can be computed",
        reason: `${what} would change the motion, and the engine cannot compute it yet.`,
        fix: "Take it out of this staging until its computation is written.",
      }),
    );
  };

  staging.bodies.forEach((body, index): void => {
    if ((body.rig.rig.loose ?? []).length > 0)
      refuse(["bodies", index, "rig"], body.id, "A part that moves by itself");
  });
  for (const statement of staging.statements) {
    const segments: readonly (string | number)[] = locateStatement(staging.staging.statements, statement.address);
    const what: string | null = missingOf(statement);
    if (what !== null) refuse(segments, statement.statement.type, what);
    if (statement.cuts.length > 0) refuse(segments, statement.statement.type, "A group that is called off");
    if (statement.frames.some(leavesOut)) refuse(segments, statement.statement.type, "A place without some statements");
  }
  for (const choice of staging.choices)
    refuse(
      locateStatement(staging.staging.statements, choice.address),
      "choice",
      "A choice that is made while the staging runs",
    );
  for (const cycle of staging.cycles)
    refuse(
      locateStatement(staging.staging.statements, cycle.address),
      "cycle",
      "A cycle whose number of passes follows from its times",
    );
  return errors;
}

/** What of a statement has no computation yet, or `null`. */
function missingOf(resolved: IAutoMovieResolvedStatement): string | null {
  const statement: IAutoMovieResolvedStatement["statement"] = resolved.statement;
  switch (statement.type) {
    case "influence":
      return "A force or a field from outside";
    case "addition":
      return "A movement on top of another one";
    case "manner":
      return "A manner of moving";
    case "replace":
    case "lock":
    case "cut":
    case "shape":
      return "A change of a body";
    case "keys":
      return "A row of wanted values";
    case "instant":
      return statement.at?.type === "event" ? "A moment that waits for an event" : null;
    case "condition":
      return statement.required === true ? "A demand that nothing judges yet" : null;
    case "meeting":
      return statement.law.type === "solid" || statement.law.type === "stick" ? "What two bodies do when they touch" : null;
    case "path":
      return statement.course.type === "rate" ? "A coordinate that runs at a rate" : null;
    case "goal":
      if (statement.aim.type === "frame" && statement.aim.turns !== undefined) return "A number of whole turns";
      return (statement.approach?.straight ?? 0) === 0 ? null : "A way that is straight in space";
    case "relation":
      return (statement.begin?.approach?.straight ?? 0) === 0 ? null : "A way that is straight in space";
    case "base":
      return null;
  }
}

/** Whether a frame is read from a movement without some of its statements. */
function leavesOut(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" && (frame.statements.length > 0 || frame.of.some(leavesOut));
}
