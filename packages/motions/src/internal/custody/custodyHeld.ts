import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import { motionHumanHeld } from "../compose/motionHumanHeld";

/**
 * Which hand holds a prop as the action enters, and how: the hand, the prop's
 * frame in the hand's grip frame, and since when.
 */
export function custodyHeld(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IHeld,
): IAutoMovieMotionHumanCustody.ICustody | null {
  const side: AutoMovieHumanSide | undefined =
    context.entry.holds.right === props.prop
      ? "right"
      : context.entry.holds.left === props.prop
        ? "left"
        : undefined;
  if (side === undefined) return null;
  return {
    subject: context.subject,
    side,
    offset: motionHumanHeld(context, side, props.prop).frame,
    start: 0,
  };
}
