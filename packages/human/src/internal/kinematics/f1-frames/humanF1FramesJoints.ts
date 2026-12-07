import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { HUMAN_F1_PLACING_CHAIN } from "../../native-body/f1-placing/HUMAN_F1_PLACING_CHAIN";

/** The chain of reference rotations, parent-first: the stored chain, which the rules of `segments` return within rounding. */
export function humanF1FramesJoints(): IAutoMovieHumanSegmentJoint[] {
  return HUMAN_F1_PLACING_CHAIN;
}
