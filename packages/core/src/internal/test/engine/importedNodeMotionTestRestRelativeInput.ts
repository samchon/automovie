import type {
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import {
  type AutoMovieCoreMotionClip,
  AutoMovieCoreQuaternion,
} from "../../../index";
import {
  importedNodeMotionTestClip as clip,
} from "./importedNodeMotionTestClip";
import {
  importedNodeMotionTestRotation as rotation,
} from "./importedNodeMotionTestRotation";
import {
  importedNodeMotionTestSkeleton as skeleton,
} from "./importedNodeMotionTestSkeleton";


/**
 * Preserve the existing nonidentity-rest input for the final lowering scenario.
 */
export function importedNodeMotionTestRestRelativeInput(
  mapping: Parameters<typeof AutoMovieCoreMotionClip.importedNodeClipToAutoMovieMotion>[0]["mapping"],
): Parameters<typeof AutoMovieCoreMotionClip.importedNodeClipToAutoMovieMotion>[0] {
  const sourceSkeleton: IAutoMovieSkeleton = skeleton();
  const restRotation: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);
  sourceSkeleton.bones[1]!.rest.rotation = restRotation;
  const neutralClip: IAutoMovieClip = clip();
  neutralClip.tracks[2] = rotation(
    "spine-node",
    [0, 1],
    [
      restRotation.x,
      restRotation.y,
      restRotation.z,
      restRotation.w,
      restRotation.x,
      restRotation.y,
      restRotation.z,
      restRotation.w,
    ],
  );
  return {
    clip: neutralClip,
    sourceSkeleton,
    mapping,
    motionId: "rest-relative",
  };
}
