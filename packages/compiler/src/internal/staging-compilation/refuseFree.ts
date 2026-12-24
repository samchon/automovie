import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { isFrameStanding } from "./isFrameStanding";
import { listFree } from "./listFree";
import { locateStatement } from "./locateStatement";
import { rootSections } from "./rootSections";
import { stagingFinding } from "./stagingFinding";

/**
 * Find the contacts with something that moves whose second nobody states.
 *
 * The plan of the times gives them the earliest second that the bounds allow. Where the
 * target moves, the true one hangs on where it is then, so the plan would play another
 * meeting than the declared one. A target that stands is met wherever its second falls.
 */
export function refuseFree(
  timed: ITimed,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  // @todo Find the second from the movement of the target, and refuse nothing here.
  const { staging, schedule } = timed;
  const free: ReadonlySet<number> = listFree(staging);
  if (free.size === 0) return [];
  const sections: readonly IRootSection[] = rootSections(timed, true);
  return staging.statements.flatMap(({ statement, address, from, frames }) => {
    const isContact: boolean = statement.type === "relation" || (statement.type === "goal" && statement.aim.type === "frame");
    if (!isContact || !free.has(from)) return [];
    const before: IAutoMovieMotionInterval | undefined = schedule.phases.find(
      ({ interval: { start, end } }) => start < end && end === schedule.seconds[from],
    )?.interval;
    const [a, b] = frames;
    if (before === undefined || a === undefined || b === undefined || isOneBody(a, b)) return [];
    const moves = (frame: IAutoMovieResolvedFrame): boolean => !isFrameStanding(staging, sections, frame, before);
    // A wish names its target first. Of a relation either side may go to the other.
    if (!moves(a) || (statement.type === "relation" && !moves(b))) return [];
    return [
      stagingFinding({
        kind: "unsupported",
        segments: locateStatement(staging.staging.statements, address),
        value: statement.type,
        expected: "A stated second for a contact with something that moves",
        reason: "When a moving target is met follows from its movement, and the engine cannot compute it yet.",
        fix: "State the second of this contact, or a wanted duration that leads to it.",
      }),
    ];
  });
}

/** Whether both frames hang on the same body alone. */
function isOneBody(a: IAutoMovieResolvedFrame, b: IAutoMovieResolvedFrame): boolean {
  const bodies: ReadonlySet<number> = new Set([...bodiesOfFrame(a), ...bodiesOfFrame(b)]);
  return bodies.size === 1 && bodiesOfFrame(a).length > 0 && bodiesOfFrame(b).length > 0;
}
