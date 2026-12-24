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
  // additions, changes, manners, events, choices that times decide, the search of a way
  // around, times by distance, rolling, and the way that keeps clear of a surface.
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
  if (staging.staging.clearance !== null && countSolidLinks(staging) > 1)
    refuse(["clearance"], staging.staging.id, "A way around what comes too near");
  for (const { prefers, statement } of staging.durations)
    if (statement !== null && prefers !== null && typeof prefers === "object" && prefers.type === "reach")
      refuse(locateStatement(staging.staging.statements, statement), "reach", "A time that follows from the distance");
  for (const statement of staging.statements) {
    const segments: readonly (string | number)[] = locateStatement(staging.staging.statements, statement.address);
    const what: string | null = missingOf(statement);
    if (what !== null) refuse(segments, statement.statement.type, what);
    if (statement.cuts.length > 0) refuse(segments, statement.statement.type, "A group that is called off");
    if (statement.frames.some(leavesOut)) refuse(segments, statement.statement.type, "A place without some statements");
    if (statement.statement.type !== "condition" && statement.frames.some(readsBase))
      refuse(segments, statement.statement.type, "A place that a body would have by its base alone");
    for (const edge of ["begin", "end"] as const)
      if (keepsClear(staging, statement, edge)) refuse([...segments, edge, "clear"], statement.statement.type, "A way that keeps clear of a surface");
    if (statement.statement.type === "relation" && statement.frames.slice(0, 2).some((frame) => isRolling(staging, frame)))
      refuse(segments, statement.statement.type, "A surface that rolls over another one");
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
    case "instant":
      return statement.at?.type === "event" ? "A moment that waits for an event" : null;
    case "meeting":
      if (statement.law.type === "pass") return null;
      return statement.law.type === "clear" ? "A way around what comes too near" : "What two bodies do when they touch";
    case "path":
      return statement.course.type === "rate" ? "A coordinate that runs at a rate" : null;
    case "goal":
      if (statement.aim.type === "frame" && statement.aim.turns !== undefined) return "A number of whole turns";
      return (statement.approach?.straight ?? 0) === 0 ? null : "A way that is straight in space";
    case "relation":
      return (statement.begin?.approach?.straight ?? 0) === 0 ? null : "A way that is straight in space";
    // The report judges a condition, and one that is required fails the compilation there.
    case "condition":
    case "base":
    case "keys":
      return null;
  }
}

/** Whether a frame is read from a movement without some of its statements. */
function leavesOut(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" && (frame.statements.length > 0 || frame.of.some(leavesOut));
}

/** Whether a frame is read from what the bases state, without any correction. */
function readsBase(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" && (frame.rule.type === "base" || frame.of.some(readsBase));
}

/** Whether a relation asks for a distance outside its time. At an end of the staging there is no such time. */
function keepsClear(
  { moments, durations }: IAutoMovieResolvedStaging,
  { statement, from, to }: IAutoMovieResolvedStatement,
  edge: "begin" | "end",
): boolean {
  if (statement.type !== "relation" || (statement[edge]?.clear ?? 0) <= 0) return false;
  if (edge === "begin") return from !== 0 && moments[from]!.second !== 0;
  // The declared end of a staging is a moment of its own that lies at the last one.
  return to !== 1 && !durations.some((one) => one.from === to && one.to === 1 && one.least === 0 && one.most === 0);
}

/** Whether a frame lies on a site whose surface rolls. */
function isRolling(staging: IAutoMovieResolvedStaging, frame: IAutoMovieResolvedFrame): boolean {
  if (frame.type !== "fixed" || frame.body === -1 || frame.site === -1) return false;
  return staging.bodies[frame.body]!.rig.rig.sites?.[frame.site]?.rolls !== undefined;
}

/** How many links have a solid, over all bodies. */
function countSolidLinks(staging: IAutoMovieResolvedStaging): number {
  return staging.bodies.flatMap(({ rig }) => rig.rig.links.filter(({ solids }) => solids.length > 0)).length;
}
