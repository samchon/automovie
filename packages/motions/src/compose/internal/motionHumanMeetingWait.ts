import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlacedAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * `AutoMovieMotionHumanMeeting.wait`: when this action must wait until for a
 * partner's event, in seconds since this action's start: the event's film
 * second, its share of the partner's plan from the partner's start, plus the
 * reaction delay (the performer's draw of the generic reaction range,
 * `AutoMovieMotionHumanVariation.reaction`, when absent, keyed by the
 * partner's event, so waits on two events draw apart).
 */
export function motionHumanMeetingWait(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IWait,
): number {
  const delay: number =
    props.delay ??
    AutoMovieMotionHumanVariation.reaction(context, {
      stimulus: `${props.partner}.${props.event}`,
    }).seconds;
  let partner: IAutoMovieMotionHumanPlacedAction | undefined;
  try {
    partner = context.action(props.partner);
  } catch (error: unknown) {
    // Not an action's anchor: an entity's plan may name the event instead.
    if (context.entity === undefined) throw error;
  }
  if (partner === undefined) {
    const at: number | undefined = context.entity!(props.partner).instant(
      props.event,
    );
    if (at === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: props.event,
        reason: `the entity ${props.partner}'s plan names no instant "${props.event}"`,
        fix: "wait on one of the entity plan's instants",
      });
    return at + delay - context.start;
  }
  const event: IAutoMovieMotionEvent | undefined = partner.plan.events.find(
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
        values: partner.plan.events.map(
          (candidate: IAutoMovieMotionEvent): string => candidate.name,
        ),
      },
      reason: `the partner's ${partner.name} has no event "${props.event}"`,
      fix: "wait on one of the partner action's events",
    });
  return (
    partner.start + event.share * partner.plan.duration + delay - context.start
  );
}
