import type { IAutoMovieHumanArmConstruction, IAutoMovieHumanBodyCalibration, IAutoMovieHumanCalibrationBone, IAutoMovieHumanHandForm, IAutoMovieHumanNailWindow, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain } from "@automovie/interface";
import "../../../generation/AutoMovieHumanHandEvents";
import { AutoMovieHumanHandForm } from "../../../generation/AutoMovieHumanHandForm";
import "../../../generation/AutoMovieHumanHandSide";
import { readHumanArmConstructionEvents } from "../AutoMovieHumanArmConstructionData";

import { limb } from "./limb";
import type { ILimb } from "./ILimb";

export function add(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanArmConstruction.IInputs,
  skeleton?: readonly IAutoMovieHumanCalibrationBone[],
): IAutoMovieHumanBodyCalibration {
  const form: IAutoMovieHumanHandForm = AutoMovieHumanHandForm.form();
  const limbs: ILimb[] = (["left", "right"] as const).map(
    (side: "left" | "right"): ILimb =>
      limb(calibration, inputs, form, side, skeleton),
  );

  return {
    ...calibration,
    chains: [
      ...calibration.chains,
      ...limbs.flatMap((l: ILimb): IAutoMovieLoftChain[] => l.chains),
    ],
    events: [
      ...calibration.events,
      ...readHumanArmConstructionEvents(form),
    ],
    poles: [
      ...calibration.poles,
      ...limbs.flatMap((l: ILimb): IAutoMovieHumanSurfacePole[] => l.poles),
    ],
    nails: [
      ...(calibration.nails ?? []),
      ...limbs.flatMap((l: ILimb): IAutoMovieHumanNailWindow[] => l.nails),
    ],
  };
}
