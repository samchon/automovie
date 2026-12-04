import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanCalibrationBone, IAutoMovieHumanSkeletonLaw } from "@automovie/interface";

import { define } from "./define";

export function derive(
  root: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanSkeletonLaw.IInputs,
): IAutoMovieHumanCalibrationBone[] {
  return define(root, inputs).bones;
}
