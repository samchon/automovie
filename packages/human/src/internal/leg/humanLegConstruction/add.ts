import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanCalibrationBone, IAutoMovieHumanLegConstruction, IAutoMovieLoftChain, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanLegChain } from "../../../generation/AutoMovieHumanLegChain";

export function add(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
  skeleton: readonly IAutoMovieHumanCalibrationBone[],
): IAutoMovieHumanBodyCalibration {
  // The body law's shared list: a leg records where it degrades.
  const found: IAutoMovieLoftContract.IDiagnostic[] =
    calibration.diagnostics ?? [];
  const chains: IAutoMovieLoftChain[] = [
    AutoMovieHumanLegChain.of(calibration, "right", inputs, skeleton, found),
    AutoMovieHumanLegChain.of(calibration, "left", inputs, skeleton, found),
  ];
  return {
    ...calibration,
    chains: [...calibration.chains, ...chains],
  };
}
