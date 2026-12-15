import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanTrunkConstruction,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanTrunkConstructionApply } from "../../../internal/trunk/trunk-construction/humanTrunkConstructionApply";
import { humanTrunkConstructionLoft } from "../../../internal/trunk/trunk-construction/humanTrunkConstructionLoft";
import { humanTrunkConstructionPrepare } from "../../../internal/trunk/trunk-construction/humanTrunkConstructionPrepare";

/**
 * The trunk and shoulders composed from their pieces: the solve closes the
 * person's tapes and paths on the trunk's own surface
 * (`AutoMovieHumanTrunkSolver`), and the two chains `trunk` and `upper` are
 * built from what it publishes (`AutoMovieHumanTrunkChains`). This file only
 * composes: the landmarks, guides, sectors, features, shoulder line, cap and
 * arm root are each their own piece.
 *
 * The ends belong to the neighbours: the crotch's height comes from the leg
 * law, the neck's bottom ring from the neck, whose layer the shoulders copy.
 * The section is mirror-symmetric, so the legs part exactly on the midline.
 */
export namespace AutoMovieHumanTrunkConstruction {
  /**
   * Calibration with the trunk's rows replaced, or added when it holds none.
   *
   * @param calibration Calibration holding the neck chain `head`.
   * @param inputs Tapes, paths and controls in calibration millimetres.
   * @param floor Height of the crotch in calibration millimetres.
   * @returns The calibration with `trunk` and `upper`, and the diagnostics of any trunk feature that broke its contract and was left out.
   */
  export function apply(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanTrunkInputs,
    floor: number,
  ): IAutoMovieResult<IAutoMovieHumanBodyCalibration, IAutoMovieGeometryError, null> {
    return humanTrunkConstructionApply(calibration, inputs, floor);
  }

  /**
   * Prepare the same solve and metadata without constructing legacy chains.
   */
  export function prepare(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanTrunkInputs,
    floor: number,
    original?: IAutoMovieHumanTrunkConstruction.IPrepareOriginal,
  ): IAutoMovieHumanTrunkConstruction.IPlacement {
    return humanTrunkConstructionPrepare(calibration, inputs, floor, original);
  }

  /**
   * Materialize the legacy receiver only when that actual geometry is requested.
   */
  export function loft(
    prepared: IAutoMovieHumanTrunkConstruction.IPlacement,
  ): IAutoMovieResult<IAutoMovieHumanBodyCalibration, IAutoMovieGeometryError, null> {
    return humanTrunkConstructionLoft(prepared);
  }
}
