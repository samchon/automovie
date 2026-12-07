import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  prepareAssembleSelectedHumanPosture,
} from "./prepareAssembleSelectedHumanPosture";

/**
 * Assemble and clamp a posture's direct canonical joints before limb fitting.
 * Last base records supply unset joints, and clinical zero supplies the rest.
 * Root, heading, direct joints and their range projection do not depend on the
 * limb goals, so one assembly serves every fit of the same direct posture.
 * Parameter body: The performer's body.
 * Returns: The reader of the assembly, with clinical zero for any joint left
 * unset by both the posture and the base.
 */
export function prepareAssembleHumanPosture(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  base?: IAutoMoviePose,
) => IAutoMovieMotionHumanPosture.IAssembled {
  return prepareAssembleSelectedHumanPosture(body, body.skeleton.bones);
}
