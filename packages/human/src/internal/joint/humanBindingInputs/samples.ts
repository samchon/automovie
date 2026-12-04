import type { IAutoMovieHumanBindingInputs } from "@automovie/interface";

import { PHASES } from "./PHASES";
import { SAMPLE_PHASES } from "./SAMPLE_PHASES";

export function samples(
  inputs: IAutoMovieHumanBindingInputs.IInputs,
): Float64Array {
  const out: number[] = [];
  const stride: number = PHASES / SAMPLE_PHASES;
  for (const chain of inputs.rings)
    for (let k: number = 0; k < chain.points.length / 3; k += stride)
      out.push(
        chain.points[3 * k]! * inputs.scale,
        chain.points[3 * k + 1]! * inputs.scale,
        chain.points[3 * k + 2]! * inputs.scale,
      );
  return Float64Array.from(out);
}
