import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../../foot-support/HUMAN_FOOT_BEARING";
import { STAGGER_FOOT_LIFT } from "../stagger-bounds/STAGGER_FOOT_LIFT";

/**
 * Read the share of a swing a stepping foot takes to rise clear of the floor.
 *
 * It is the share of a walking swing its lift takes to set down from the
 * floor's contact height (`walkFoot.prepareSwing`).
 *
 * @param body The body.
 * @returns The share.
 */
export function readStaggerRise(
  body: IAutoMovieMotionHumanActionContext["body"],
): number {
  return (
    Math.asin(
      Math.sqrt(
        HUMAN_FOOT_BEARING / (STAGGER_FOOT_LIFT * body.measure.hipHeight),
      ),
    ) / Math.PI
  );
}
