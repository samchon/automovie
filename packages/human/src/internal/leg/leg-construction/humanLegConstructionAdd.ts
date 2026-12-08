import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanLegConstruction,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanLegChainOf } from "../leg-chain/humanLegChainOf";

/**
 * Calibration with both legs added, for a body that holds none.
 *
 * @param calibration Calibration holding `trunk` and the feet, stood.
 * @param inputs Tape measures in calibration millimetres.
 * @param skeleton The bind skeleton the legs are lofted on.
 */
export function humanLegConstructionAdd(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
  skeleton: readonly IAutoMovieHumanCalibrationBone[],
): IAutoMovieHumanBodyCalibration {
  // The body law's shared list: a leg records where it degrades.
  const found: IAutoMovieLoftContract.IDiagnostic[] =
    calibration.diagnostics ?? [];
  const chains: IAutoMovieLoftChain[] = [
    humanLegChainOf(calibration, "right", inputs, skeleton, found),
    humanLegChainOf(calibration, "left", inputs, skeleton, found),
  ];
  return {
    ...calibration,
    chains: [...calibration.chains, ...chains],
  };
}
