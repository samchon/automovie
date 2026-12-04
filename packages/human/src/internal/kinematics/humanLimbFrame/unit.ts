import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { scale } from "./scale";
import { norm } from "./norm";

export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return scale(a, 1 / (norm(a) || 1));
}
