import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../../authoring/AutoMovieMotionHumanFrame";

/**
 * A frame target's world point at the action's start.
 */
export function at(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieVector3 {
  return AutoMovieMotionHumanFrame.prepareAt(context, { target })(0).position;
}
