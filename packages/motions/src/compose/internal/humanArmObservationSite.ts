import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { poseBones } from "../../posture/internal/poseBones";
import { humanLimbGoalWorld } from "../../posture/internal/humanLimbGoalWorld";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";

/*
 * Convert an arm goal to its physical contact site on the actual pose.
 */
export function humanArmObservationSite(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  carry: Pick<
    IAutoMovieMotionHumanArmPlanned.IPlanned,
    "side" | "skinDistance" | "disc"
  >,
  goal: IAutoMovieHumanLimbGoal,
  source?: IAutoMoviePoseResolution.ISource,
): HumanArmTrajectoryModel.ISite {
  const world: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
    body,
    pose,
    `${carry.side}Arm`,
    goal,
    source === undefined || goal.on === undefined
      ? undefined
      : (): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
          poseBones(
            body,
            pose,
            readHumanPoseResolution(source),
            new Set<AutoMovieHumanoidBone>([goal.on!]),
          ),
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
    ...(carry.skinDistance === undefined
      ? {}
      : { skinDistance: carry.skinDistance }),
    // A touch is met exactly: its site has no region
    // (`IAutoMovieHumanLimbGoal.touch`).
    disc:
      goal.touch === true
        ? 0
        : (carry.disc ?? AutoMovieEngineFilmTolerance.SELF),
    ...(world.rotation === undefined ? {} : { rotation: world.rotation }),
    ...(goal.touch === true ? { touch: true as const } : {}),
    ...(goal.freedom === undefined ? {} : { freedom: goal.freedom }),
  };
}
