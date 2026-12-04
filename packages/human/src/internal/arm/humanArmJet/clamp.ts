import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { c } from "./c";

export function clamp(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return a[0] <= 0 ? c(0) : a[0] >= 1 ? c(1) : a;
}
