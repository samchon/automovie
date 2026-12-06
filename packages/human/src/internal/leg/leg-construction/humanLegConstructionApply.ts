import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanCalibrationBone, IAutoMovieHumanLegConstruction, IAutoMovieLoftChain, IAutoMovieLoftContract } from "@automovie/interface";
import { humanLegChainOf } from "../leg-chain/humanLegChainOf";

/**
 * Calibration whose legs are generated from its own foot and trunk.
 *
 * @param calibration Calibration holding `trunk`, `foot.*` and leg chains, whose rows are replaced; not modified.
 * @param inputs Tape measures in calibration millimetres.
 * @param skeleton The bind skeleton the legs are lofted on.
 */
export function humanLegConstructionApply(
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
          ? humanLegChainOf(
              calibration,
              "left",
              inputs,
              skeleton,
              found,
            )
          : c.name === "leg.right"
            ? humanLegChainOf(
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
