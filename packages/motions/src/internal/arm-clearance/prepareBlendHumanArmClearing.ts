import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_RATIOS } from "./HUMAN_ARM_CLEARING_RATIOS";

/**
 * An arm before clearing, turned by its carry's clearing at a ratio of the
 * way: the turns of the two keys around the ratio
 * (`HUMAN_ARM_CLEARING_RATIOS`) carried between them in proportion. The
 * ratio is clamped to [0, 1]; the later key is not read on a key itself.
 * Parameter turn: The reader of a key's turn by its index.
 * Returns: The reader of the arm's joint angles, its upper arm's abduction and
 * elbow's flexion turned and the rest unchanged, from the arm before clearing at
 * the ratio and the ratio.
 */
export function prepareBlendHumanArmClearing(
  turn: (key: number) => readonly [number, number],
): (
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  ratio: number,
) => IAutoMovieMotionHumanArmClearance.IArm {
  const keys: readonly number[] = HUMAN_ARM_CLEARING_RATIOS;
  const lengths: readonly IKey[] = keys
    .slice(0, -1)
    .map(
      (start: number, key: number): IKey => ({
        start,
        length: keys[key + 1]! - start,
      }),
    );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      lengths.length,
      (index: number): number => lengths[index]!.start,
    );
  return (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    ratio: number,
  ): IAutoMovieMotionHumanArmClearance.IArm => {
    const at: number = Math.min(1, Math.max(0, ratio));
    const before: number = after(at) - 1;
    const { start, length }: IKey = lengths[before]!;
    const weight: number = (at - start) / length;
    const a: readonly [number, number] = turn(before);
    const b: readonly [number, number] = weight === 0 ? a : turn(before + 1);
    return {
      upper: [
        arm.upper[0],
        arm.upper[1] + a[0] + (b[0] - a[0]) * weight,
        arm.upper[2],
      ],
      lower: [
        arm.lower[0] + a[1] + (b[1] - a[1]) * weight,
        arm.lower[1],
        arm.lower[2],
      ],
      hand: arm.hand,
    };
  };
}

/**
 * A key's ratio of the way and how far the next key is.
 */
interface IKey {
  start: number;
  length: number;
}
