import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanTrunkInputs } from "@automovie/interface";

import { prepare } from "./prepare";
import { loft } from "./loft";

export function apply(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanTrunkInputs,
  floor: number,
): IAutoMovieHumanBodyCalibration {
  return loft(prepare(calibration, inputs, floor));
}
