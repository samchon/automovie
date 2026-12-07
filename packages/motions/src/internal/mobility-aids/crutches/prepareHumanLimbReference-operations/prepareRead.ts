import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * A bone's clinical angles in a pose, clinical zero where it has no record.
 */
export function prepareRead(
  bone: AutoMovieHumanoidBone,
): (pose: IAutoMoviePose) => readonly [number, number, number] {
  return (pose: IAutoMoviePose): readonly [number, number, number] => {
    const joint: IAutoMovieJointPose | undefined = pose.joints.find(
      (j: IAutoMovieJointPose): boolean => j.bone === bone,
    );
    return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
  };
}
