import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { c } from "./c";
import { div } from "./div";
import { sqrt } from "./sqrt";
import { vmul } from "./vmul";
import { dot } from "./dot";

export function unit(a: AutoMovieVector3Jet2): AutoMovieVector3Jet2 {
  return vmul(a, div(c(1), sqrt(dot(a, a))));
}
