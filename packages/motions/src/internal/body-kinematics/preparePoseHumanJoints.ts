import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * A body's rootless pose holding a posture's clinical joint degrees.
 * Parameter body: The body whose skeleton the pose names.
 * Returns: The reader of the pose from each bone's flexion, abduction and twist,
 * degrees.
 */
export function preparePoseHumanJoints(
  body: IAutoMovieMotionHumanBody,
): (joints: IAutoMovieMotionHumanPosture["joints"]) => IAutoMoviePose {
  const skeleton: IAutoMoviePose["skeleton"] = body.skeleton.id;
  return (joints: IAutoMovieMotionHumanPosture["joints"]): IAutoMoviePose => ({
    skeleton,
    root: null,
    joints: Object.entries(joints).map(([bone, set]): IAutoMovieJointPose => {
      const [flexion, abduction, twist] = set!;
      return {
        bone: bone as AutoMovieHumanoidBone,
        flexion,
        abduction,
        twist,
      };
    }),
  });
}
