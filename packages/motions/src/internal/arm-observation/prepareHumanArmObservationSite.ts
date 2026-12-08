import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { ISite as IHumanArmTrajectoryModelSite } from "../arm-trajectory/human-arm-trajectory-model/ISite";
import { prepareHumanLimbGoalWorld } from "../limb-chain-placement/prepareHumanLimbGoalWorld";

/**
 * Convert an arm goal to its physical contact site on the actual pose.
 */
export function prepareHumanArmObservationSite(
  body: IAutoMovieMotionHumanBody,
  carry: Pick<
    IAutoMovieMotionHumanArmPlanned.IPlanned,
    "side" | "skinDistance" | "disc"
  >,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
) => IHumanArmTrajectoryModelSite {
  const limb: "leftArm" | "rightArm" =
    carry.side === "left" ? "leftArm" : "rightArm";
  const skin: Pick<IHumanArmTrajectoryModelSite, "skinDistance"> =
    carry.skinDistance === undefined
      ? {}
      : { skinDistance: carry.skinDistance };
  const disc: number = carry.disc ?? AutoMovieEngineFilmTolerance.SELF;
  const toWorld: ReturnType<typeof prepareHumanLimbGoalWorld> =
    prepareHumanLimbGoalWorld(body, limb);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
  ): IHumanArmTrajectoryModelSite => {
    const world: IAutoMovieHumanLimbGoal = toWorld(pose, goal);
    return {
      point:
        world.contact === undefined
          ? world.point
          : AutoMovieEngineVector3.add(
              world.point,
              AutoMovieEngineQuaternion.rotateVector(
                world.rotation ?? AutoMovieEngineQuaternion.identity(),
                world.contact,
              ),
            ),
      contact: world.contact ?? { x: 0, y: 0, z: 0 },
      ...(world.limits === undefined ? {} : { limits: world.limits }),
      ...skin,
      // A touch is met exactly: its site has no region
      // (`IAutoMovieHumanLimbGoal.touch`).
      disc: goal.touch === true ? 0 : disc,
      ...(world.rotation === undefined ? {} : { rotation: world.rotation }),
      ...(goal.touch === true ? { touch: true as const } : {}),
      ...(goal.freedom === undefined ? {} : { freedom: goal.freedom }),
    };
  };
}
