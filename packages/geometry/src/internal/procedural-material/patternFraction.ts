import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { patternConstant } from "./patternConstant";
import { patternProduct } from "./patternProduct";

/** Remove whole turns before multiplying by an angular frequency. */
export function patternFraction(
  position: IAutoMovieProceduralPattern,
  index: IAutoMovieProceduralPattern = { type: "floor", of: position },
): IAutoMovieProceduralPattern {
  return {
    type: "sum",
    of: [position, patternProduct(patternConstant(-1), index)],
  };
}
