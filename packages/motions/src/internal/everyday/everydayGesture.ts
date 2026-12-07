import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGesture } from "../../authoring/AutoMovieMotionHumanGesture";
import { GESTURE_INTERRUPTS } from "../human-gesture/GESTURE_INTERRUPTS";

/**
 * Prepare a gesture on the entry support or over a carrier.
 */
export function everydayGesture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
): IAutoMovieMotionHumanPrepared {
  const stroke: IAutoMovieMotionHumanGesture.IPreparedStroke =
    AutoMovieMotionHumanGesture.prepareStroke(context, context.params);
  const motion: IAutoMovieMotionHumanGesture.IBoundStroke = stroke.bind(
    stroke.phases,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    // The prepared posture part supplies the gesture's event list.
    phases: { ...stroke.phases, events: () => [] },
    base: motion.part,
    parts: [],
    interrupts: GESTURE_INTERRUPTS,
    overlay: true,
    ...(motion.balanceWindow === undefined
      ? {}
      : { balanceWindow: motion.balanceWindow }),
  });
}
