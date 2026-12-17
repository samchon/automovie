import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanChainRings,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_BINDING_INPUTS_PHASES } from "../../internal/joint/binding-inputs/HUMAN_BINDING_INPUTS_PHASES";
import { humanBindingInputsRings } from "../../internal/joint/binding-inputs/humanBindingInputsRings";

/** The skin of a body's chains as rings, which its neutral posture reads. */
export namespace AutoMovieHumanBindingInputs {
  /**
   * Phases per ring of a body's skin (convention: 48, 7.5 degrees apart, fine
   * enough to find the widest skin of a section for the resting arm and the
   * thighs).
   */
  export const PHASES = HUMAN_BINDING_INPUTS_PHASES;

  /**
   * Sample the skin of a body's chains as rings.
   *
   * @param calibration The body.
   * @param names Chains to sample by name, or null for every chain.
   * @returns One record per chain, in the calibration's order.
   */
  export function rings(
    calibration: IAutoMovieHumanBodyCalibration,
    names: RegExp | null,
  ): IAutoMovieResult<IAutoMovieHumanChainRings[], IAutoMovieGeometryError, null> {
    return humanBindingInputsRings(calibration, names);
  }
}
