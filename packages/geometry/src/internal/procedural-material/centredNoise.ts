import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { patternConstant } from "./patternConstant";
import { patternProduct } from "./patternProduct";

/** Map the signed octave sum to unit coverage. */
export function centredNoise(
  noise: IAutoMovieProceduralPattern.INoise,
): IAutoMovieProceduralPattern {
  return {
    type: "sum",
    of: [patternConstant(0.5), patternProduct(patternConstant(0.5), noise)],
  };
}
