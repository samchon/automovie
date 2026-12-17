import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { gripSecond } from "../../prop-custody/gripSecond";
import type { IHandSpan } from "./IHandSpan";

/**
 * Admit the prepared action's own dependency guarantee only where it owns
 * the complete placed pose and the hold is rigid. An overlay, layer, live
 * track or another hold can introduce an extra read. A grip extending into
 * a later action keeps the independent trajectory.
 */
export function followsDisplayedHand(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  { side, start, end, grips, props }: IHandSpan,
): boolean {
  const segment: IAutoMovieMotionHumanSegment | undefined =
    person.entered?.(start);
  if (
    segment === undefined ||
    segment !== person.entered?.(end) ||
    segment.motion.inputs.length !== 0 ||
    segment.motion.tracks.some(
      (track) =>
        track.type === "posture" &&
        ((track.follows?.length ?? 0) !== 0 ||
          track.placed !== undefined ||
          track.preparePlaced !== undefined),
    ) ||
    person.overlays.length !== 0 ||
    person.layers.length !== 0 ||
    props.length !== 1 ||
    grips.some((grip) => grip.arrives !== undefined || grip.inHand !== undefined)
  )
    return false;
  const hand: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const subject: string = self.props[props[0]!]!.prop.subject;
  // The incoming hold this action took over has already stopped carrying the
  // hand. A riding hold can still influence the displayed pose after its end.
  if (
    person.holds.some(
      (hold) =>
        hold.source !== segment &&
        !(
          hold.side === side &&
          hold.prop === subject &&
          hold.takenBy === segment.entry &&
          hold.end <= start &&
          hold.riding !== true
        ),
    )
  )
    return false;
  const { offset, entryTime, motion }: IAutoMovieMotionHumanSegment = segment;
  return motion.contacts.some(
    ({ kind, part, support, start: from, end: to }): boolean =>
      kind === "grip" &&
      part === hand &&
      support.kind === "prop" &&
      support.subject === subject &&
      support.followDisplayedHand === true &&
      Math.max(entryTime, offset + gripSecond(motion, from)) === start &&
      end <= offset + gripSecond(motion, to),
  );
}
