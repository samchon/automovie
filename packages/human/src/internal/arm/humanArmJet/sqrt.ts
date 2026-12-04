import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { apply } from "./apply";

export function sqrt(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  const r: number = Math.sqrt(a[0]);
  return apply(a, r, 1 / (2 * r), -1 / (4 * r * a[0]));
}
