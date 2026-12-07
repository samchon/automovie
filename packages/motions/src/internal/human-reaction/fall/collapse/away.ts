import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCollapse,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../../../authoring/AutoMovieMotionHumanFrame";

/**
 * The side a sideways fall goes to: away from the blow, to the left with no
 * blow or one from straight ahead.
 */
export function away(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
): AutoMovieHumanSide {
  if (context.params.target === undefined) return "left";
  const across: number = AutoMovieMotionHumanFrame.prepareRelative(context, {
    target: AutoMovieMotionHumanFrame.of(context, {
      target: context.params.target,
    }),
    in: { type: "root" },
  })(0).position.x;
  return across > 0 ? "right" : "left";
}
