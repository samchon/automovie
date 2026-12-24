import { AutoMovieGeometryDefaultJointAxes, AutoMovieGeometryPoseResolutionOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { HUMANOID_JOINT_AXES } from "../humanoid-rom/HUMANOID_JOINT_AXES";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";

/**
 * Turns of a joint from the T-pose, with one angle at the least, the middle and the
 * greatest value of its range and the others at rest.
 */
export function humanJointTurns(bone: string): readonly IAutoMovieQuaternion[] {
  const limits = DEFAULT_HUMANOID_ROM[bone];
  const turn = AutoMovieGeometryPoseResolutionOperations.prepareJointToQuaternion(
    HUMANOID_JOINT_AXES[bone] ?? AutoMovieGeometryDefaultJointAxes,
    HUMANOID_REST_FRAMES[bone],
  );
  return (["flexion", "abduction", "twist"] as const).flatMap((axis) => {
    const range = limits?.[axis];
    return range
      ? [range.min, (range.min + range.max) / 2, range.max].map((angle) => turn({ flexion: null, abduction: null, twist: null, [axis]: angle }))
      : [];
  });
}
