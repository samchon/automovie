import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import { prepareExternalHumanFrame } from "../reference-frames/prepareExternalHumanFrame";

/**
 * A frame target's world frame, with its velocity, angular velocity and
 * acceleration, read at a second of the action.
 */
export function framePrepareSample(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.IAt, "target" | "delay">,
): (t: number) => IAutoMovieMotionFrameSample {
  return prepareExternalHumanFrame(context, props.target, props.delay).sample;
}
