import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { apply } from "./apply";

export function cos(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return apply(a, Math.cos(a[0]), -Math.sin(a[0]), -Math.cos(a[0]));
}
