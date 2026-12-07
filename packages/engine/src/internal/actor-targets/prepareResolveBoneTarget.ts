import type { IAutoMovieActionTarget, IAutoMovieActorContext, IAutoMovieMotion, IAutoMoviePose, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { prepareSamplePose } from "../keyframes/motionSampling";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";

export function prepareResolveBoneTarget(
  target: IAutoMovieActionTarget,
  context: IAutoMovieActorContext | undefined,
  motion: IAutoMovieMotion | undefined,
): (t: number) => IAutoMovieVector3 | null {
  if (target.kind !== "bone" || context?.rig === undefined)
    return (): null => null;
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    prepareResolvePose(
      context.rig,
      HUMANOID_JOINT_AXES,
      context.restFrames,
      undefined,
      [target.bone],
    );
  const facing: IAutoMovieQuaternion =
    prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      context.facingDeg,
    );
  const poseAt: ((t: number) => IAutoMoviePose) | undefined =
    motion === undefined
      ? undefined
      : prepareSamplePose(motion);
  return (t: number): IAutoMovieVector3 | null => {
    const [resolved]: IAutoMovieResolvedBone[] = resolve(
      poseAt === undefined ? context.restPose : poseAt(t),
    );
    return resolved === undefined
      ? null
      : add(
          context.position,
          // The FK walk starts at `pose.root.translation`, so its world
          // position already carries locomotion exactly once. Rotate that
          // model-space point into the staged facing, then translate to the
          // actor.
          rotateVector(
            facing,
            resolved.worldPosition,
          ),
        );
  };
}
