import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_RATIOS } from "./HUMAN_ARM_CLEARING_RATIOS";

/**
 * The turn one key of a carry's clearing gives its arm: shoulder abduction
 * and elbow flexion, clinical degrees, the cleared arm's less the planned
 * arm's at the key's ratio. The fixed ends retain their angles.
 * Parameter input: The arm the turn is solved on (`planned`) and the clearing
 * of an arm at a ratio (`clear`).
 * Returns: The reader of the abduction and flexion turns, degrees, from the
 * key's index in `HUMAN_ARM_CLEARING_RATIOS`.
 */
export function prepareSolveHumanArmClearingTurn(
  input: ISolveHumanArmClearingTurnInput,
): (key: number) => readonly [number, number] {
  const ratios: readonly number[] = HUMAN_ARM_CLEARING_RATIOS;
  return (key: number): readonly [number, number] => {
    if (key <= 0 || key >= ratios.length - 1) return [0, 0];
    const ratio: number = ratios[key]!;
    const arm: IAutoMovieMotionHumanArmClearance.IArm = input.planned(ratio);
    const cleared: IAutoMovieMotionHumanArmClearance.IArm = input.clear(
      arm,
      ratio,
    );
    return [cleared.upper[1] - arm.upper[1], cleared.lower[0] - arm.lower[0]];
  };
}

/**
 * The arm a key's turn is solved on and the clearing of an arm at a ratio.
 */
interface ISolveHumanArmClearingTurnInput {
  planned: (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm;
  clear: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    ratio: number,
  ) => IAutoMovieMotionHumanArmClearance.IArm;
}
