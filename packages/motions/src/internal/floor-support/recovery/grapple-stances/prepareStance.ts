import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import type { IEntry as IGrappleStancesEntry } from "./IEntry";

/**
 * Prepare the standing stance which lets the pelvis and trunk turn
 * separately.
 * Parameter entry: The actor's entry.
 * Parameter direction: 1 for a right lead, -1 for a left.
 * Returns: The reader of the stance by the ratio of the entry.
 */
export function prepareStance(
  entry: IGrappleStancesEntry,
  direction: number,
): (ratio: number) => IAutoMovieMotionHumanLieDown.IPose {
  const tilt: number = direction * entry.roll;
  const twist: number = direction * entry.twist;
  const spread: number = entry.armSpread ?? 0;
  return (ratio: number): IAutoMovieMotionHumanLieDown.IPose => {
    const depth: number = entry.depth * ratio;
    const armSpread: number = 12 + spread * ratio;
    return {
      pitch: entry.pitch * ratio,
      roll: tilt * ratio,
      joints: {
        spine: [0, 0, twist * ratio * 0.4],
        chest: [0, 0, twist * ratio * 0.6],
        leftUpperLeg: [depth, 7, 0],
        rightUpperLeg: [depth, 7, 0],
        leftLowerLeg: [depth, 0, 0],
        rightLowerLeg: [depth, 0, 0],
        leftUpperArm: [16 * ratio, armSpread, 0],
        rightUpperArm: [16 * ratio, armSpread, 0],
        leftLowerArm: [35 * ratio, 0, 0],
        rightLowerArm: [35 * ratio, 0, 0],
      },
    };
  };
}
