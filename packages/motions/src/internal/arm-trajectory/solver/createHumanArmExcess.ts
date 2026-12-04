import { HUMAN_ARM_EXCESS_CROSSING } from "../../../posture/internal/HUMAN_ARM_EXCESS_CROSSING";
import type { IHumanArmExcess } from "../../../posture/internal/IHumanArmExcess";

/*
 * A new excess accumulator.
 * Returns: The accumulator, noting nothing yet.
 */
export function createHumanArmExcess(): IHumanArmExcess {
  return {
    values: new Array<number>(HUMAN_ARM_EXCESS_CROSSING + 1).fill(-Infinity),
  };
}
