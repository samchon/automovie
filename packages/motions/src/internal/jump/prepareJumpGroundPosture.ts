import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type {
  HumanArmSwingAngles,
} from "../arm-trajectory/swing/HumanArmSwingAngles";
import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { JUMP_ARMS } from "./JUMP_ARMS";
import { prepareRanged } from "./prepareRanged";

/**
 * Fit the reaching foot during push-off and clear the arms against the bent
 * legs.
 * Parameter body: The jumping body's limb lengths and collision geometry.
 * Parameter phase: The reaching side during push-off, or the two-foot landing.
 * Returns: The reader of the corrected ground-phase demands for both endpoint
 * construction and playback, at the ground phase's actual lowered posture and
 * world goals, the stepping foot's prepared pitch (`rangeSteppingFoot.pitch`)
 * and the arms' hints.
 */
export function prepareJumpGroundPosture(
  body: IAutoMovieMotionHumanBody,
  phase: "left" | "right" | "landing",
): (
  posture: IAutoMovieMotionHumanPosture,
  solved?: number,
  hinted?: HumanArmSwingAngles,
) => IAutoMovieMotionHumanPosture {
  const ranged: ReturnType<typeof prepareRanged> = prepareRanged(body, phase);
  const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    body,
    JUMP_ARMS,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    solved?: number,
    hinted?: HumanArmSwingAngles,
  ): IAutoMovieMotionHumanPosture =>
    swing(ranged(posture, solved), undefined, hinted);
}
