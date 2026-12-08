import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";

/** Read the board's displayed sole frames at one action-local second. */
export function frameBinding(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IBindingProps,
): IAutoMovieMotionHumanFrame.IBindingResult {
  return AutoMovieMotionHumanFrame.prepareBinding(context, props)(props.time);
}
