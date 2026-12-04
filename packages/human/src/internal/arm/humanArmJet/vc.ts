import type { AutoMovieVector3Jet2, AutoMovieVector3Tuple } from "@automovie/interface";

import { c } from "./c";

export function vc(v: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Jet2 {
  return [c(v[0]), c(v[1]), c(v[2])];
}
