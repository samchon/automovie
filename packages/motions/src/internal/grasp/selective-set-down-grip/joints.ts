import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** Joint poses from clinical digit angles. */
export function joints(
  shape: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieJointPose[] {
  return (Object.keys(shape) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
      const [flexion, abduction, twist] = shape[bone]!;
      return { bone, flexion, abduction, twist };
    },
  );
}
