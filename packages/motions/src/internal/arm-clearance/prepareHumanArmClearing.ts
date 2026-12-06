import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_RATIOS } from "../../internal/arm-clearance/HUMAN_ARM_CLEARING_RATIOS";
import { prepareBlendHumanArmClearing } from "../../internal/arm-clearance/prepareBlendHumanArmClearing";
import { prepareSolveHumanArmClearingTurn } from "../../internal/arm-clearance/prepareSolveHumanArmClearingTurn";

/**
 * An arm on its way between two poses, kept clear along the way by one
 * trajectory: the clearing turn is solved once at the fixed ratios of the
 * way (`HUMAN_ARM_CLEARING_RATIOS`) and carried between two neighbouring ones
 * in proportion, and both ends, which hold the room they hold, take none.
 *
 * The room an arm lacks does not fall steadily as it is let out: a forearm
 * that leaves the flank meets the ridge between two shapes of the trunk a few
 * degrees farther out, so the least turn that clears it, solved afresh at
 * each instant, drops from beyond the ridge to before it between two
 * instants. A reach read 9 degrees of clearing at one ratio and 12 degrees a
 * two-hundredth earlier, a step of 32 mm at the wrist. Solved at fixed ratios
 * and carried between them, the turn is a continuous function of the ratio
 * while the rest of the body holds still; between two keys the arm is as
 * clear as the proportion of two clear arms is.
 * Parameter input: The arm at a ratio of the way before any clearing
 * (`plain`); the arm the keys' turns are solved on (`planned`: the carry
 * toward a fixed arrival, so the trajectory is a constant of the carry;
 * `plain` when absent); and the clearing of an arm at a ratio (`clear`, which
 * returns it turned in its upper arm's abduction and its elbow's flexion
 * only).
 * Returns: The arm's joint angles at a ratio of the way.
 */
export function prepareHumanArmClearing(
  input: IPrepareHumanArmClearingInput,
): (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm {
  const solve = prepareSolveHumanArmClearingTurn({
    planned: input.planned ?? input.plain,
    clear: input.clear,
  });
  const turns: readonly (readonly [number, number])[] =
    HUMAN_ARM_CLEARING_RATIOS.map(
      (_: number, key: number): readonly [number, number] => solve(key),
    );
  function turn(key: number): readonly [number, number] {
    return turns[key]!;
  }
  const plain: (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm =
    input.plain;
  const blend: ReturnType<typeof prepareBlendHumanArmClearing> =
    prepareBlendHumanArmClearing(turn);
  return (ratio: number): IAutoMovieMotionHumanArmClearance.IArm =>
    blend(plain(ratio), ratio);
}

/**
 * The arm before any clearing, the arm the keys are solved on and the
 * clearing of an arm at a ratio.
 */
interface IPrepareHumanArmClearingInput {
  plain: (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm;
  planned?: (ratio: number) => IAutoMovieMotionHumanArmClearance.IArm;
  clear: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    ratio: number,
  ) => IAutoMovieMotionHumanArmClearance.IArm;
}
