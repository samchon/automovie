import type { IAutoMovieQuaternion } from "@automovie/interface";

import { clinicalTurn } from "../figure-rig/clinicalTurn";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";

/**
 * Turns of a joint from the T-pose, with one angle at the least, the middle and the
 * greatest value of its range and the others at rest.
 */
export function humanJointTurns(bone: string): readonly IAutoMovieQuaternion[] {
  return (["flexion", "abduction", "twist"] as const).flatMap((axis) => {
    const range = HUMAN_JOINT_LIMITS[bone]?.[axis];
    return range
      ? [range.min, (range.min + range.max) / 2, range.max].map((angle) =>
          clinicalTurn(bone, { [axis]: angle }),
        )
      : [];
  });
}
