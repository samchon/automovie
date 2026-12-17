import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import type { IHumanNeutralPosePolicy } from "./IHumanNeutralPosePolicy";

/**
 * Create a Neutral-0 skin-build pose callback from an injectable articulated /
 * bound joint policy.
 *
 * Scientific basis (`Source`: Neutral-0 clinical convention, Wu et al. 2002,
 * 2005):
 * - Every articulated joint not deferred to linear-blend skinning (`bound`)
 *   receives the `3 x 3` identity rotation `I_3`, aligning adjacent ISB
 *   segment frames at zero joint angle.
 * - Bound joints, rigid attachments, and unarticulated trunk frames return
 *   `undefined` so they retain their reference mount during skin assembly.
 */
export function createHumanNeutralPose(
  policy: IHumanNeutralPosePolicy,
): IAutoMovieHumanF1Placement.IPose {
  const articulated: ReadonlySet<string> = new Set(policy.articulated);
  const bound: ReadonlySet<string> = new Set(policy.bound);
  return (name: string): AutoMovieMatrix3Tuple | undefined =>
    articulated.has(name) && !bound.has(name)
      ? HUMAN_SEGMENT_FRAME_IDENTITY
      : undefined;
}
