import type {
  IAutoMovieConstructionOutlinePair,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { partConstructionViewsLength } from "./partConstructionViewsLength";

/** Convert a view's two edges to millimetres. */
export function partConstructionViewsPair(
  p: IAutoMovieConstructionOutlinePair,
): IAutoMovieViewPart.IPair {
  return {
    positive: partConstructionViewsLength(p.positive),
    negative: partConstructionViewsLength(p.negative),
  };
}
