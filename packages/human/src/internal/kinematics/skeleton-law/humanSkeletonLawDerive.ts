import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanSkeletonLaw,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanSkeletonLawDefine } from "./humanSkeletonLawDefine";

/**
 * Preserve the existing bones-only reader while production consumes the
 * complete anatomical definition.
 */
export function humanSkeletonLawDerive(
  root: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanSkeletonLaw.IInputs,
): IAutoMovieResult<IAutoMovieHumanCalibrationBone[], IAutoMovieGeometryError, null> {
  const law = humanSkeletonLawDefine(root, inputs);
  return law.success ? { success: true, value: law.value.bones } : law;
}
