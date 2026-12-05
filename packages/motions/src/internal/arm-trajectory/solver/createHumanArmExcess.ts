import { HUMAN_ARM_EXCESS_CROSSING } from "./HUMAN_ARM_EXCESS_CROSSING";
import type { IHumanArmExcess } from "./IHumanArmExcess";

/**
 * A new excess accumulator.
 * Returns: The accumulator, noting nothing yet.
 */
export function createHumanArmExcess(): IHumanArmExcess {
  return {
    values: new Array<number>(HUMAN_ARM_EXCESS_CROSSING + 1).fill(-Infinity),
  };
}
