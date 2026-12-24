import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IPasses } from "./IPasses";
import { locateStatement } from "./locateStatement";
import { muteStatement } from "./muteStatement";
import { stagingFinding } from "./stagingFinding";

/** A staging that can be played, with what of the declared one is not in it. */
interface IOmitted {
  /** The same object when nothing had to be left out of it. */
  readonly staging: IAutoMovieResolvedStaging;
  readonly findings: readonly IPasses.IFinding[];
}

/**
 * Leave out of a staging what no written part of the engine calculates, and name each piece.
 *
 * Each of these would change the motion. So it is played without them, and an author reads
 * what is missing from it. What only judges is not among them, because the report says of it
 * that it was not tested.
 *
 * Most of them need no change, because nothing that solves reads them. A statement about a
 * place that nobody can read goes as a whole. A surface that rolls lets go in the two
 * directions in which it would else slide along.
 */
export function omitMissing(staging: IAutoMovieResolvedStaging): IOmitted {
  // @todo Every row leaves this list when its part is called: loose parts, influences,
  // additions on frames, changes, events, choices that times decide, the search of a way
  // around, rolling, and the way that keeps clear of a surface.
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
  const statements: readonly IAutoMovieResolvedStatement[] = staging.statements.map((resolved) => {
    const { statement, address, frames, cuts } = resolved;
    const segments: readonly (string | number)[] = locateStatement(staging.staging.statements, address);
    const what: string | null = missingOf(resolved);
    if (what !== null) tell(segments, statement.type, what);
    if (statement.type === "path" && cuts.length > 0) tell(segments, statement.type, "The place on a way at which a group is called off");
    for (const edge of ["begin", "end"] as const)
      if (keepsClear(staging, resolved, edge)) tell([...segments, edge, "clear"], statement.type, "A way that keeps clear of a surface");
    if (statement.type !== "condition" && frames.some((frame) => leavesOut(frame) || readsBase(frame))) {
      tell(segments, statement.type, frames.some(leavesOut) ? "A place without some statements" : "A place that a body would have by its base alone");
      return muteStatement(resolved);
    }
    if (statement.type !== "relation" || !frames.slice(0, 2).some((frame) => isRolling(staging, frame))) return resolved;
    tell(segments, statement.type, "A surface that rolls over another one");
    return { ...resolved, statement: { ...statement, hold: { ...statement.hold, x: { type: "open" as const }, z: { type: "open" as const } } } };
  });
  for (const choice of staging.choices)
    tell(locateStatement(staging.staging.statements, choice.address), "choice", "A choice that is made while the staging runs");
  for (const cycle of staging.cycles)
    tell(locateStatement(staging.staging.statements, cycle.address), "cycle", "A cycle whose number of passes follows from its times");
  return {
    staging: statements.every((one, number) => one === staging.statements[number]) ? staging : { ...staging, statements },
    findings,
  };
}

/** What of a statement has no computation yet, or `null`. */
function missingOf(resolved: IAutoMovieResolvedStatement): string | null {
  const statement: IAutoMovieResolvedStatement["statement"] = resolved.statement;
  switch (statement.type) {
    case "influence":
      return "A force or a field from outside";
    case "addition":
      return statement.on.some(({ type }) => type === "frame") ? "A movement of a frame on top of another one" : null;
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
    // The report judges a condition, and one that is required is named there when it is missed.
    case "condition":
    case "base":
    case "keys":
    // Its values, its seed and its shifts in place and time stand in the numbers that were read, and
    // its draw is laid with the additions.
    case "manner":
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
