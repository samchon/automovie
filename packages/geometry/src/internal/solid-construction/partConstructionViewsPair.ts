import type { IAutoMovieConstructionOutlinePair } from "@automovie/interface";

import { partConstructionViewsLength } from "./partConstructionViewsLength";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";

/** Convert a view's two edges to millimetres. */
export function partConstructionViewsPair(
  p: IAutoMovieConstructionOutlinePair,
): IAutoMovieViewPart.IPair {
  return {
    positive: partConstructionViewsLength(p.positive),
    negative: partConstructionViewsLength(p.negative),
  };
}
