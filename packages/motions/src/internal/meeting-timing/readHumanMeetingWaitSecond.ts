import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlacedAction,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read the other action's or entity's event on the entering action clock. */
export function readHumanMeetingWaitSecond(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IWait,
): number {
  // Keyed by the partner's event, so waits on two events draw apart.
  const delay: number =
    props.delay ??
    AutoMovieMotionHumanVariation.reaction(context, {
      stimulus: `${props.partner}.${props.event}`,
    }).delay;
  let partner: IAutoMovieMotionHumanPlacedAction | undefined;
  try {
    partner = context.action(props.partner);
  } catch (error: unknown) {
    // Not an action's anchor: an entity's plan may name the event instead.
    if (context.entity === undefined) throw error;
  }
  if (partner === undefined) {
    const time: number | undefined = context.entity!(props.partner).instant(
      props.event,
    );
    if (time === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: props.event,
        reason: `the entity ${props.partner}'s plan names no instant "${props.event}"`,
        fix: "wait on one of the entity plan's instants",
      });
    return time + delay - context.offset;
  }
  const event: IAutoMovieMotionEvent | undefined = partner.motion.events.find(
    (candidate: IAutoMovieMotionEvent): boolean =>
      candidate.name === props.event,
  );
  if (event === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: props.event,
      feasible: {
        kind: "alternatives",
        values: partner.motion.events.map(
          (candidate: IAutoMovieMotionEvent): string => candidate.name,
        ),
      },
      reason: `the partner's ${partner.name} has no event "${props.event}"`,
      fix: "wait on one of the partner action's events",
    });
  return (
    partner.offset + event.time + delay - context.offset
  );
}
