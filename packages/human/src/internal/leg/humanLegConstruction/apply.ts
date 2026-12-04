import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanCalibrationBone, IAutoMovieHumanLegConstruction, IAutoMovieLoftChain, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanLegChain } from "../../../generation/AutoMovieHumanLegChain";

export function apply(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
  skeleton: readonly IAutoMovieHumanCalibrationBone[],
): IAutoMovieHumanBodyCalibration {
  // The body law's shared list: a leg records where it degrades.
  const found: IAutoMovieLoftContract.IDiagnostic[] =
    calibration.diagnostics ?? [];
  return {
    ...calibration,
    chains: calibration.chains.map(
      (c: IAutoMovieLoftChain): IAutoMovieLoftChain =>
        c.name === "leg.left"
          ? AutoMovieHumanLegChain.of(
              calibration,
              "left",
              inputs,
              skeleton,
              found,
            )
          : c.name === "leg.right"
            ? AutoMovieHumanLegChain.of(
                calibration,
                "right",
                inputs,
                skeleton,
                found,
              )
            : c,
    ),
  };
}
