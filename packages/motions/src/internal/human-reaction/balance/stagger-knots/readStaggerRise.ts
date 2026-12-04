import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../../../../posture/internal/HUMAN_FOOT_BEARING";
import { STAGGER_FOOT_LIFT } from "../stagger-bounds/STAGGER_FOOT_LIFT";

/**
 * The share of a swing a stepping foot takes to rise clear of the floor: the
 * share of a walking swing its lift takes to set down from the floor's
 * contact height (`walkFoot.prepareSwing`).
 * Parameter body: The body.
 * Returns: The share.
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
