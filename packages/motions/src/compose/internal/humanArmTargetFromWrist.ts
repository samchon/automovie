import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assembleHumanArmTarget } from "./assembleHumanArmTarget";

/*
 * Keep an already placed wrist and its actual elbow hint as a contact goal.
 * Parameter wrist: Actual wrist point/rotation from the owning surface placement.
 * Parameter bend: Actual world-metre elbow hint, including a completed default
 * search.
 * Parameter contact: Original hand-local surface offset in metres.
 * Returns: A fresh goal wrapper borrowing these numerical payloads; a contact
 * shorter than 1e-9 metres is absent.
 */
export function humanArmTargetFromWrist(
  wrist: IAutoMovieMotionHumanHand.IWrist,
  bend: IAutoMovieVector3,
  contact: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  return assembleHumanArmTarget(
    wrist,
    bend,
    contact,
    AutoMovieEngineVector3.length(contact) >= 1e-9,
  );
}
