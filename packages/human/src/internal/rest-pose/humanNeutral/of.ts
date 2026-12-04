import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanNeutral } from "@automovie/interface";

import { derive } from "./derive";

export function of(
  _calibration: IAutoMovieHumanBodyCalibration,
  source: IAutoMovieHumanNeutral.OfSource,
): IAutoMovieHumanNeutral.IOutput {
  const { rings, joints }: IAutoMovieHumanNeutral.ISource = source();
  return derive(rings, joints);
}
