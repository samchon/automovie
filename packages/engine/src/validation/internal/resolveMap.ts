import type {
  IAutoMovieCollisionActor,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";
import { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

export function resolveMap(
  actor: IAutoMovieCollisionActor,
  time: number,
  topology: IAutoMovieSkeletonTopology,
): Map<AutoMovieHumanoidBone, IAutoMovieVector3> {
  return new Map(
    AutoMovieEngineKinematics.resolvePose(
      AutoMovieEngineMotionSampling.samplePose(actor.motion, time),
      actor.skeleton,
      actor.jointAxes,
      actor.restFrames,
      topology,
    ).map(
      (
        bone: IAutoMovieResolvedBone,
      ): [AutoMovieHumanoidBone, IAutoMovieVector3] => [
        bone.bone,
        bone.worldPosition,
      ],
    ),
  );
}
