import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanLegConstruction,
} from "@automovie/interface";

import { humanLegStandOf } from "../../internal/leg/leg-stand/humanLegStandOf";

/**
 * The feet moved rigidly under the stance: each foot stands under its leg's
 * ankle, its chains and poles shifted horizontally by the move from its own
 * frame to the stance. The stance is the skeleton's ankle when the skeleton is
 * given, and otherwise the leg law's line at the ankle.
 */
export namespace AutoMovieHumanLegStand {
  /**
   * Calibration with the feet moved rigidly under the stance.
   *
   * @param calibration Calibration holding the foot family and trunk; not
   *   modified.
   * @param inputs Tape measures in calibration millimetres.
   * @param skeleton The bind skeleton: each foot stands under its ankle.
   *   Absent, the stance is read from the prior's line here.
   */
  export function of(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanLegConstruction.IInputs,
    skeleton?: readonly IAutoMovieHumanCalibrationBone[],
  ): IAutoMovieHumanBodyCalibration {
    return humanLegStandOf(calibration, inputs, skeleton);
  }
}
