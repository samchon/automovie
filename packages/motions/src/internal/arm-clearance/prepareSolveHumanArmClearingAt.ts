import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { prepareBlendHumanArmClearing } from "../../internal/arm-clearance/prepareBlendHumanArmClearing";
import { prepareSolveHumanArmClearingTurn } from "../../internal/arm-clearance/prepareSolveHumanArmClearingTurn";

/**
 * The arm a carry's clearing trajectory (`prepareHumanArmClearing`) gives at
 * one ratio of the way, for a carry read once: only the two keys around the
 * ratio are cleared, and the arm is the one the prepared trajectory reads.
 * Parameter input: The arm before any clearing (`plain`), the arm the keys
 * are solved on (`planned`, `plain` when absent) and the clearing of an arm at
 * a ratio (`clear`).
 * Returns: The reader of the arm's joint angles at the ratio asked for.
 */
export function prepareSolveHumanArmClearingAt(
  input: ISolveHumanArmClearingAtInput,
): (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm {
  const turn = prepareSolveHumanArmClearingTurn({
    planned: input.planned ?? input.plain,
    clear: input.clear,
  });
  const plain = input.plain;
  const blend = prepareBlendHumanArmClearing(turn);
  return (ratio: number): IAutoMovieMotionHumanArmClearance.IArm =>
    blend(plain(ratio), ratio);
}

/**
 * The arm before any clearing, the arm the keys are solved on and the clearing
 * of an arm at a ratio.
 */
interface ISolveHumanArmClearingAtInput {
  plain: (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm;
  planned?: (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm;
  clear: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    ratio: number,
  ) => IAutoMovieMotionHumanArmClearance.IArm;
}
