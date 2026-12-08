import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanBodyRootsNormal } from "./humanBodyRootsNormal";

/** Outward unit normal of a chain at a chart point. */
export function humanBodyRootsOutward(chain: IAutoMovieLoftChain, s: number, t: number): AutoMovieVector3Tuple {
  return humanBodyRootsNormal(chain, s, t);
}
