import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../primitives/human/authoring/navigation/AutoMovieMotionHumanEntry";
import type { AutoMovieMotionHumanFencing } from "../../templates/activity/striking/AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanLocomotion } from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";

/** Check the named prop before preparing a route that carries the entry grip. */
export function prepareHeldTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFencing.IArmedTravel>,
): ReturnType<typeof AutoMovieMotionHumanLocomotion.travel> {
  const grip: ReturnType<typeof AutoMovieMotionHumanEntry.held> =
    AutoMovieMotionHumanEntry.held(context, {
      prop: context.params.prop,
      axis: "prop",
    });
  if (!grip.success) return grip;
  return AutoMovieMotionHumanLocomotion.travel(context);
}
