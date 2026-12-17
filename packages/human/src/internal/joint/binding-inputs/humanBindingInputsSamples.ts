import type { IAutoMovieHumanBindingInputs } from "@automovie/interface";

import { HUMAN_BINDING_INPUTS_PHASES } from "./HUMAN_BINDING_INPUTS_PHASES";
import { HUMAN_BINDING_INPUTS_SAMPLE_PHASES } from "./HUMAN_BINDING_INPUTS_SAMPLE_PHASES";

/**
 * The skin samples the binding measures depths and ramps on.
 *
 * @returns Every chain's rings at {@link SAMPLE_PHASES} phases, metres, three numbers each.
 */
export function humanBindingInputsSamples(
  inputs: IAutoMovieHumanBindingInputs.IInputs,
): Float64Array {
  const out: number[] = [];
  const stride: number = HUMAN_BINDING_INPUTS_PHASES /
    HUMAN_BINDING_INPUTS_SAMPLE_PHASES;
  for (const chain of inputs.rings)
    for (let k: number = 0; k < chain.points.length / 3; k += stride)
      out.push(
        chain.points[3 * k]! * inputs.scale,
        chain.points[3 * k + 1]! * inputs.scale,
        chain.points[3 * k + 2]! * inputs.scale,
      );
  return Float64Array.from(out);
}
