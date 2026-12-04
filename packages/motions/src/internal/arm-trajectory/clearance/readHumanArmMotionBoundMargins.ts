import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../../posture/internal/HUMAN_ARM_TRAJECTORY_SKIN";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmExcess } from "../../../posture/internal/IHumanArmExcess";

/**
 * The margins a pair reading leaves, millimetres by bucket: how far below
 * the refusal (`TOLERANCE` past the skin) each bucket's largest noted bound
 * stands; unbounded where the reading noted none.
 * Parameter excess: The bounds the reading noted, complete: no reader of it
 * stopped at a witness.
 * Returns: The margins.
 */
export function readHumanArmMotionBoundMargins(excess: IHumanArmExcess): number[] {
  return excess.values.map(
    (value: number): number => HUMAN_ARM_TRAJECTORY_TOLERANCE + HUMAN_ARM_TRAJECTORY_SKIN - value,
  );
}
