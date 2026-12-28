import type { IAutoMoviePlanFilmSamples } from "@automovie/interface";

import { prepareFilmSamples } from "./prepareFilmSamples";

/**
 * Plan the sub-frame shutter and lens samples a directly rendered frame
 * averages with equal weight (Hammersley set, Shirley & Chiu 1997 concentric
 * disk map, Cook et al. 1984 decorrelated shutter-lens permutation).
 */
export function planFilmSamples(
  props: IAutoMoviePlanFilmSamples.IProps,
): IAutoMoviePlanFilmSamples.ISample[] {
  return prepareFilmSamples(props)(props.seconds);
}
