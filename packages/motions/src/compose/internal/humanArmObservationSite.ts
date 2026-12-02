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
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanLimbGoalWorld } from "../../posture/internal/humanLimbGoalWorld";

/*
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
) => HumanArmTrajectoryModel.ISite {
  const limb: "leftArm" | "rightArm" =
    carry.side === "left" ? "leftArm" : "rightArm";
  const skin: Pick<HumanArmTrajectoryModel.ISite, "skinDistance"> =
    carry.skinDistance === undefined
      ? {}
      : { skinDistance: carry.skinDistance };
  const disc: number = carry.disc ?? AutoMovieEngineFilmTolerance.SELF;
  const toWorld: ReturnType<typeof prepareHumanLimbGoalWorld> =
    prepareHumanLimbGoalWorld(body, limb);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
  ): HumanArmTrajectoryModel.ISite => {
    const world: IAutoMovieHumanLimbGoal = toWorld(
      pose,
      goal,
      goal.on === undefined
        ? undefined
        : (): IAutoMovieResolvedBones =>
            preparePoseBones(body, [goal.on!])(pose),
    );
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
