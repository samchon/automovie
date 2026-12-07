import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { HUMAN_F1_PLACEMENT_ARTICULATED } from "./HUMAN_F1_PLACEMENT_ARTICULATED";
import { HUMAN_F1_PLACEMENT_BOUND } from "./HUMAN_F1_PLACEMENT_BOUND";

/**
 * The pose the neutral skin is built at: every articulated joint (`ARTICULATED`) at the identity, its segment's axes parallel to its
 * parent's, the Neutral-0 of every hinge, except the joints in `BOUND`, which keep their reference mounts. The root, the trunk's frames
 * and the rigid parts (`RIGID`) keep their reference rotations, since none of them is a joint's angle. The neutral itself is this skin
 * moved by `AutoMovieHumanF1Bind` to `AutoMovieHumanF1.neutralTarget`'s rotations.
 */
export function HUMAN_F1_PLACEMENT_NEUTRAL(name: string): AutoMovieMatrix3Tuple | undefined {
  return HUMAN_F1_PLACEMENT_ARTICULATED.includes(name) && !HUMAN_F1_PLACEMENT_BOUND.includes(name)
    ? HUMAN_SEGMENT_FRAME_IDENTITY
    : undefined;
}
