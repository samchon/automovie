import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanLocomotion } from "../../locomotion/AutoMovieMotionHumanLocomotion";
import type { AutoMovieMotionHumanFencing } from "../../striking/AutoMovieMotionHumanFencing";

/** Check the named prop before preparing a route that carries the entry grip. */
export function prepareHeldTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFencing.IArmedTravel>,
): ReturnType<typeof AutoMovieMotionHumanLocomotion.travel> {
  const grip: ReturnType<typeof AutoMovieMotionHumanEntry.held> =
    AutoMovieMotionHumanEntry.held(context, { prop: context.params.prop, axis: "prop" });
  if (!grip.success) return grip;
  return AutoMovieMotionHumanLocomotion.travel(context);
}
