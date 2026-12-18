import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanFloorRest } from "../body-kinematics/prepareHumanFloorRest";

/**
 * Prepare one unchanged body's reader of the root height that rests a
 * posture's trunk and limbs, as their joint angles hold them, on a level
 * support: its limb goals are dropped, so a reach or a plant the posture
 * carries does not move what touches the floor.
 * Parameter body: The canonical body, unchanged for the owning plan.
 * Parameter support: The support's world height, metres; zero when absent.
 * Returns: A reader of a posture, its root height ignored, giving the root's
 * world height in metres.
 */
export function prepareHumanFloorRestHeight(
  body: IAutoMovieMotionHumanBody,
  support: number = 0,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number {
  const rest: ReturnType<typeof prepareHumanFloorRest> =
    prepareHumanFloorRest(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): number => rest({ ...posture, limbs: {} }, projection).floor + support;
}
