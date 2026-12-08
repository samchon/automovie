import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

/**
 * A bone's last record in a pose, clinical zero where it has none.
 */
export function prepareJoint(
  bone: AutoMovieHumanoidBone,
): (joint: IAutoMovieJointPose | undefined) => IAutoMovieJointPose {
  return (joint: IAutoMovieJointPose | undefined): IAutoMovieJointPose =>
    joint ?? { bone, flexion: 0, abduction: 0, twist: 0 };
}
