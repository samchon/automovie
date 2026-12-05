import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assembleHumanArmTarget } from "../../internal/arm-targeting/assembleHumanArmTarget";

/**
 * Keep an already placed wrist and its actual elbow hint as a contact goal.
 * Parameter contact: Original hand-local surface offset in metres.
 * Returns: The reader of a fresh goal wrapper borrowing these numerical
 * payloads, at the actual wrist point/rotation from the owning surface placement
 * and the actual world-metre elbow hint, including a completed default search;
 * a contact shorter than 1e-9 metres is absent.
 */
export function prepareHumanArmTargetFromWrist(
  contact: IAutoMovieVector3,
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  bend: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const hasContact: boolean = AutoMovieEngineVector3.length(contact) >= 1e-9;
  return (
    wrist: IAutoMovieMotionHumanHand.IWrist,
    bend: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal =>
    assembleHumanArmTarget(wrist, bend, contact, hasContact);
}
