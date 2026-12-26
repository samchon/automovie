import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import { isFrameStanding } from "../frame-moving/isFrameStanding";
import { sidesOf } from "../frame-moving/sidesOf";
import { bodyOfBoth } from "../frame-owners/bodyOfBoth";
import { isJointedApart } from "../frame-owners/isJointedApart";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { approachOf } from "../target-solving/approachOf";
import { groupClocks } from "./groupClocks";

/**
 * Numbers of the contacts with something that moves whose second nobody states.
 *
 * The plan of the times gives them the earliest second that the bounds allow. Where the target
 * moves, the true second hangs on where it is then. A target that stands is met wherever its second
 * falls.
 *
 * It is asked for the times that are played, because a later second can fall into a time in
 * which the target moves.
 */
export function findFree(timed: ITimed): readonly number[] {
  const { staging, schedule } = timed;
  const clocks: Int32Array = groupClocks(staging);
  if (!clocks.some((group) => group !== 0)) return [];
  const sections: readonly IRootSection[] = rootSections(timed, true);
  return staging.statements.flatMap((resolved, number): readonly number[] => {
    const { statement, from } = resolved;
    const [a, b] = sidesOf(staging, resolved);
    const met: number | undefined = schedule.seconds[from];
    if (
      clocks[from] === 0 || met === undefined || Number.isNaN(met) || a === undefined || b === undefined
    )
      return [];
    // A stated approach has its own elapsed time even when both ends wait
    // for something else. Only an open interval needs a meeting search.
    const leaves: number | null = approachOf(resolved)?.from ?? null;
    if (leaves !== null && clocks[leaves] === clocks[from]) return [];
    const before: IAutoMovieMotionInterval = arrivalAt(schedule.seconds, met);
    const body: number | null = bodyOfBoth(a, b);
    const moves = (
      side: readonly IAutoMovieResolvedFrame[],
      other: readonly IAutoMovieResolvedFrame[],
    ): boolean =>
      body === null
        ? side.some((frame) => !isFrameStanding({ timed, sections, statement: number }, frame, before))
        : isJointedApart(staging.bodies[body]!.rig, side, other);
    // A wish for a frame names its target first. Of anything else either side may go to the other.
    const isAimed: boolean = statement.type === "goal" && statement.aim.type === "frame";
    return moves(a, b) && (isAimed || moves(b, a)) ? [number] : [];
  });
}

/**
 * The time just before a contact in which the same statements hold.
 *
 * Every movement begins and ends at a moment, so what moves there moves up to the contact. The
 * phases do not serve here, because only relations and bodies cut them. A contact at the begin
 * has no such time, and the second itself counts.
 */
function arrivalAt(
  seconds: Float64Array,
  met: number,
): IAutoMovieMotionInterval {
  const earlier: Float64Array = seconds.filter((second) => second < met);
  return { start: earlier.length === 0 ? met : Math.max(...earlier), end: met };
}
