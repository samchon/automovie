import { AutoMovieGeometryPoseResolutionOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

/**
 * Prepare the poses in which a capture stands its joints, with the shoulder
 * girdle following each raised arm where the entry leaves it open.
 */
export function prepareHumanCapturePose(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jointAxes" | "restFrames">,
): (joints: readonly IAutoMovieJointPose[]) => IAutoMoviePose {
  const follow: (pose: IAutoMoviePose) => IAutoMoviePose =
    AutoMovieGeometryPoseResolutionOperations.prepareFollowPose(
      prepared.skeleton,
      prepared.jointAxes,
      prepared.restFrames,
      AutoMovieHumanoidJointAxes,
    );
  return (joints: readonly IAutoMovieJointPose[]): IAutoMoviePose =>
    follow({
      skeleton: prepared.skeleton.id,
      root: null,
      joints: joints.map((joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint })),
    });
}
