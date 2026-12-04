import type { AutoMovieVector3Tuple, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { cross } from "./cross";

export function normal(f: IAutoMovieLoftSectionFrame): AutoMovieVector3Tuple {
  return cross(f.v, f.u);
}
