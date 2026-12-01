import type {
  IAutoMovieCollisionActor,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";
import { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";
import { resolvePose } from "../../kinematics/internal/resolvePose";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

export function resolveMap(
  actor: IAutoMovieCollisionActor,
  time: number,
  topology: IAutoMovieSkeletonTopology,
): Map<AutoMovieHumanoidBone, IAutoMovieVector3> {
  return new Map(
    resolvePose(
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
