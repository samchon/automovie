import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";

/**
 * Read the margins a pair reading leaves, millimetres by bucket.
 *
 * A margin is how far each bucket's largest noted bound stands below the
 * refusal (`TOLERANCE` past the skin), unbounded where the reading noted
 * none.
 *
 * @param excess The bounds the reading noted, complete: no reader of it
 *   stopped at a witness.
 * @returns The margins.
 */
export function readHumanArmMotionBoundMargins(
  excess: IHumanArmExcess,
): number[] {
  return excess.values.map(
    (value: number): number => HUMAN_ARM_TRAJECTORY_TOLERANCE + HUMAN_ARM_TRAJECTORY_SKIN - value,
  );
}
