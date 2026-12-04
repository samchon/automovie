import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { c } from "./c";
import { apply } from "./apply";

export function smooth(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  const t: number = a[0];
  if (t <= 0) return c(0);
  if (t >= 1) return c(1);
  return apply(a, t * t * (3 - 2 * t), 6 * t - 6 * t * t, 6 - 12 * t);
}
