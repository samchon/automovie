import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { Sample } from "./Sample";
import { prepareEvaluation } from "./prepareEvaluation";

/**
 * The tracks' posture at an action second, and the goals closed under it,
 * whose planted limbs are still to be placed again over what was laid since.
 * Parameter body: The body the motion was prepared for.
 * Parameter motion: The motion.
 * Parameter still: Whether nothing is laid over the postures' goals.
 * Returns: The reader at an action second, with the live inputs' frames, the
 * channels read, the posture beneath and what each posture's fits continue,
 * by its slot.
 */
export function evaluatorPrepareSample(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  still: boolean,
): Sample {
  return prepareEvaluation(body, motion, still);
}
