import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegConstruction,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { HUMAN_LEG_CHAIN_ANKLE_STEP } from "../../internal/leg/leg-chain/HUMAN_LEG_CHAIN_ANKLE_STEP";
import { HUMAN_LEG_CHAIN_CURVE_STEP } from "../../internal/leg/leg-chain/HUMAN_LEG_CHAIN_CURVE_STEP";
import { HUMAN_LEG_CHAIN_STEP } from "../../internal/leg/leg-chain/HUMAN_LEG_CHAIN_STEP";
import { humanLegChainJoints } from "../../internal/leg/leg-chain/humanLegChainJoints";
import { humanLegChainKept } from "../../internal/leg/leg-chain/humanLegChainKept";
import { humanLegChainNeighboured } from "../../internal/leg/leg-chain/humanLegChainNeighboured";
import { humanLegChainOf } from "../../internal/leg/leg-chain/humanLegChainOf";

/**
 * One leg's chain `leg.<side>`: the layers between the ankle ring and the
 * crotch ring, each the section of {@link AutoMovieHumanLegSection} at its
 * station with its station derivative, in the left leg's canonical frame and
 * the side's reflection.
 *
 * Central differences inside, one-sided of second order at the ends: nothing
 * exists past the rings. The skin depths at the joints (the distance from each
 * joint to the skin nearest it) size the joints' bends, over which the frames
 * turn and the rows are spaced.
 */
export namespace AutoMovieHumanLegChain {
  /** The hip, knee and ankle of a side, read in the canonical frame. */
  export function joints(
    skeleton: readonly IAutoMovieHumanCalibrationBone[],
    side: "left" | "right",
    sign: 1 | -1,
  ): IAutoMovieHumanLegAxis.IJoints {
    return humanLegChainJoints(skeleton, side, sign);
  }

  /**
   * One leg's chain.
   *
   * @param calibration Calibration holding `trunk` and the feet.
   * @param side The leg's side.
   * @param inputs Tape measures in calibration millimetres.
   * @param skeleton The bind skeleton the leg is lofted on.
   * @param diagnostics The list a broken contract is recorded in; the chain is
   *   still made, its broken rows replaced by their valid neighbours and a
   *   broken relief left out.
   */
  export function of(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
    inputs: IAutoMovieHumanLegConstruction.IInputs,
    skeleton: readonly IAutoMovieHumanCalibrationBone[],
    diagnostics: IAutoMovieLoftContract.IDiagnostic[] | undefined = undefined,
  ): IAutoMovieLoftChain {
    return humanLegChainOf(calibration, side, inputs, skeleton, diagnostics);
  }

  /** Station step of the section differences, mm. */
  export const STEP = HUMAN_LEG_CHAIN_STEP;

  /**
   * Station step of the one-sided differences of the foot's chain under its top
   * ring, mm: three steps span under a millimetre, inside the foot's last
   * station span, where its station spline is one cubic.
   */
  export const ANKLE_STEP = HUMAN_LEG_CHAIN_ANKLE_STEP;

  /**
   * Station step of the rings' one-sided second differences, mm: ten section
   * steps, so the second difference stands well over the section's own rounding
   * and stays within the first millimetre past each ring.
   */
  export const CURVE_STEP = HUMAN_LEG_CHAIN_CURVE_STEP;

  /**
   * The stations that keep the layer contract: each at least the least layer
   * gap over the last one kept. When the list breaks it, the broken
   * rows are left out and the contract's message is recorded once.
   *
   * @param producer The chain, for the message.
   * @param stations The placed stations, mm.
   * @param diagnostics The list a broken contract is recorded in.
   */
  export function kept(
    producer: string,
    stations: readonly number[],
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  ): number[] {
    return humanLegChainKept(producer, stations, diagnostics);
  }

  /**
   * Layers with each broken one replaced by its nearest valid neighbour's row
   * at its own station: the base row rule of the totality contract, so a broken
   * layer leaves a flat band and never an undefined surface.
   *
   * @param built The layers, a broken one as null.
   * @param stations Their stations, mm.
   * @throws When no layer is valid, since no neighbour can then stand in.
   */
  export function neighboured(
    built: readonly (IAutoMovieLoftChain.ILayer | null)[],
    stations: readonly number[],
  ): IAutoMovieLoftChain.ILayer[] {
    return humanLegChainNeighboured(built, stations);
  }
}
