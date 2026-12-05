import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** Clinical digit angles from joint poses. */
export function angles(
  list: readonly IAutoMovieJointPose[],
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    list.map(
      (
        joint: IAutoMovieJointPose,
      ): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
        joint.bone,
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
      ],
    ),
  );
}
