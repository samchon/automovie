import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  HUMAN_HAND_ALIGNMENT_PARALLEL as PARALLEL,
} from "./HUMAN_HAND_ALIGNMENT_PARALLEL";
import type { HumanHandAxis } from "./HumanHandAxis";
import {
  projectHumanHandAlignment as projected,
} from "./projectHumanHandAlignment";

/**
 * Complete the original projected normal/forward basis, retaining its parallel
 * refusal.
 */
function basis(
  frame: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
): IAutoMovieQuaternion {
  const out: IAutoMovieQuaternion | undefined = projected(frame);
  if (out === undefined) throw new Error(PARALLEL);
  return out;
}

export { basis as humanHandAlignmentBasis };
