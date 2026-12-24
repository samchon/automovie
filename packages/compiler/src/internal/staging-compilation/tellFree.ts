import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { isFrameStanding } from "./isFrameStanding";
import { isJointedApart } from "./isJointedApart";
import { listFree } from "./listFree";
import { locateStatement } from "./locateStatement";
import { ownersOfFrame } from "./ownersOfFrame";
import { rootSections } from "./rootSections";
import { stagingFinding } from "./stagingFinding";

/** The frames of one side of a contact. */
type Side = readonly IAutoMovieResolvedFrame[];

/**
 * Name the contacts with something that moves whose second nobody states.
 *
 * The plan of the times gives them the earliest second that the bounds allow, and they are
 * played then. Where the target moves, the true second hangs on where it is then, so another
 * meeting is played than the declared one. A target that stands is met wherever its second falls.
 *
 * It is asked for the times that are played, because a later second can fall into a time in
 * which the target moves.
 */
export function tellFree(timed: ITimed): readonly IPasses.IFinding[] {
  // @todo Find the second from the movement of the target, and tell nothing here.
  const { staging, schedule } = timed;
  const free: ReadonlySet<number> = listFree(staging);
  if (free.size === 0) return [];
  const sections: readonly IRootSection[] = rootSections(timed, true);
  return staging.statements.flatMap((resolved, number) => {
    const { statement, address, from } = resolved;
    const [a, b] = sidesOf(staging, resolved);
    const met: number | undefined = schedule.seconds[from];
    if (!free.has(from) || met === undefined || Number.isNaN(met) || a === undefined || b === undefined) return [];
    const before: IAutoMovieMotionInterval = arrivalAt(schedule.seconds, met);
    const body: number | null = bodyOfBoth(a, b);
    const moves = (side: Side, other: Side): boolean =>
      body === null
        ? side.some((frame) => !isFrameStanding({ timed, sections, statement: number }, frame, before))
        : isJointedApart(staging.bodies[body]!.rig, side, other);
    // A wish for a frame names its target first. Of anything else either side may go to the other.
    const isAimed: boolean = statement.type === "goal" && statement.aim.type === "frame";
    if (!moves(a, b) || (!isAimed && !moves(b, a))) return [];
    return [
      stagingFinding({
        kind: "uncalculated",
        segments: locateStatement(staging.staging.statements, address),
        value: statement.type,
        expected: "A stated second for a contact with something that moves",
        reason: `When a moving target is met follows from its movement, and the engine does not calculate it yet. It is played at ${met} s, the earliest second that the bounds allow.`,
        fix: "State the second of this contact, or a wanted duration that leads to it.",
      }),
    ];
  });
}

/** Both sides of what a relation or a goal brings together, or nothing when it has no two. */
function sidesOf(staging: IAutoMovieResolvedStaging, { statement, frames, sets }: IAutoMovieResolvedStatement): readonly Side[] {
  if (statement.type !== "relation" && statement.type !== "goal") return [];
  return frames.length > 1 ? frames.slice(0, 2).map((frame) => [frame]) : sets.slice(0, 2).map((set) => framesOfSet(staging, set));
}

/** One frame for each link whose solids a group names. */
function framesOfSet({ bodies }: IAutoMovieResolvedStaging, { parts }: IAutoMovieResolvedSet): Side {
  return parts.flatMap(({ body, links, solids }): Side => {
    // The numbers of single solids name no link, so all links of their body count.
    const named: readonly number[] = solids.length > 0 ? [...bodies[body]!.rig.links.keys()] : [...links];
    return named.map((link) => ({
      type: "fixed",
      body,
      link,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }));
  });
}

/**
 * The time just before a contact in which the same statements hold.
 *
 * Every movement begins and ends at a moment, so what moves there moves up to the contact. The
 * phases do not serve here, because only relations and bodies cut them. A contact at the begin
 * has no such time, and the second itself counts.
 */
function arrivalAt(seconds: Float64Array, met: number): IAutoMovieMotionInterval {
  const earlier: Float64Array = seconds.filter((second) => second < met);
  return { start: earlier.length === 0 ? met : Math.max(...earlier), end: met };
}

/** The one body on which both sides hang, or `null`. */
function bodyOfBoth(a: Side, b: Side): number | null {
  const own: readonly number[] = a.flatMap(ownersOfFrame);
  const other: readonly number[] = b.flatMap(ownersOfFrame);
  const first: number | undefined = own[0];
  return first !== undefined && other.length > 0 && [...own, ...other].every((body) => body === first) ? first : null;
}
