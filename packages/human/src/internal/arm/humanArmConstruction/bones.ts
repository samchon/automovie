import type { IAutoMovieHumanArmConstruction, IAutoMovieHumanBodyCalibration, IAutoMovieHumanHandForm } from "@automovie/interface";
import "../../../generation/AutoMovieHumanHandEvents";
import { AutoMovieHumanHandForm } from "../../../generation/AutoMovieHumanHandForm";
import "../../../generation/AutoMovieHumanHandSide";

import { limb } from "./limb";

export function bones(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanArmConstruction.IInputs,
): Record<"left" | "right", IAutoMovieHumanArmConstruction.IBones> {
  const form: IAutoMovieHumanHandForm = AutoMovieHumanHandForm.form();
  return {
    left: limb(calibration, inputs, form, "left", undefined, false).bones,
    right: limb(calibration, inputs, form, "right", undefined, false).bones,
  };
}
