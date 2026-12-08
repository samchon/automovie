import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanCarrying } from "../../carrying/AutoMovieMotionHumanCarrying";

/**
 * Walk with a rigid box whose attitude follows the authored course.
 */
export function carryingCarryBox(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IRigidRow>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanCarrying.carry({
    ...context,
    params: { ...context.params, type: "box" },
  });
}
