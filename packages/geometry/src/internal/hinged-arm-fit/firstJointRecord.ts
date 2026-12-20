import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * A pose's first record of a bone, or clinical zero where it has none.
 */
export function firstJointRecord(
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointPose {
  return (
    pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    ) ?? { bone, flexion: 0, abduction: 0, twist: 0 }
  );
}
