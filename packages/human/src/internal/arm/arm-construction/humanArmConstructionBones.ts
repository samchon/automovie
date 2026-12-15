import type {
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanHandForm,
} from "@automovie/interface";

import "../../../generation/hand/palm/AutoMovieHumanHandEvents";
import "../../../generation/hand/palm/AutoMovieHumanHandSide";
import { humanHandForm } from "../../hand/hand-form/humanHandForm";
import { humanArmConstructionLimb } from "./humanArmConstructionLimb";

/**
 * Both arms' bone landmarks from the shoulder rings and the inputs, before
 * the arms are lofted: the same law, crease, joints and digit lines the skin
 * is built on.
 *
 * @param calibration Calibration holding `upper` and its event.
 * @param inputs Lengths in calibration millimetres.
 * @returns Each side's landmarks.
 */
export function humanArmConstructionBones(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanArmConstruction.IInputs,
): Record<"left" | "right", IAutoMovieHumanArmConstruction.IBones> {
  const form: IAutoMovieHumanHandForm = humanHandForm();
  return {
    left: humanArmConstructionLimb(calibration, inputs, form, "left", undefined, false).bones,
    right: humanArmConstructionLimb(calibration, inputs, form, "right", undefined, false).bones,
  };
}
