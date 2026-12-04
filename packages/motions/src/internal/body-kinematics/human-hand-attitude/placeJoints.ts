import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMoviePose, IAutoMovieJointPose } from "@automovie/interface";

/**
 * A pose's records at their bones' indices, each bone's first record, which a
 * pose lists sparsely and in the order its fits left them.
 */
export function placeJoints(
  pose: IAutoMoviePose,
): (IAutoMovieJointPose | undefined)[] {
  const placed: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of pose.joints) {
    const at: number = AutoMovieEngineBoneIndex[joint.bone];
    if (placed[at] === undefined) placed[at] = joint;
  }
  return placed;
}
