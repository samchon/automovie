import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanGesture, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGesture } from "../../authoring/AutoMovieMotionHumanGesture";
import { gesture as gesturing } from "../human-gesture/gesture";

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
    interrupts: gesturing.interrupts,
    overlay: gesturing.overlay,
    ...(motion.balanceWindow === undefined
      ? {}
      : { balanceWindow: motion.balanceWindow }),
  });
}
