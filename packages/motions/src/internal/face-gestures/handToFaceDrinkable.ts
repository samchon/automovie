import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanGraspUse,
} from "@automovie/interface";

import { graspUseRegion } from "../grasp/graspUseRegion";

/**
 * Whether a grip was chosen for a use at a region of the face (`handToFace`):
 * its `use` brings the working point to that region, the mouth named as `mouth`
 * or as the region itself.
 *
 * @param use The grip's chosen use, if any.
 * @param region The face region the task brings the working point to.
 * @returns Whether the use brings the working point there.
 */
export function handToFaceDrinkable(
  use: IAutoMovieMotionHumanGraspUse.IUse | undefined,
  region: AutoMovieHumanoidRegion,
): boolean {
  return graspUseRegion(use?.at) === region;
}
