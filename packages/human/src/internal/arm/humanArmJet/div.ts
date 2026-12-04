import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { mul } from "./mul";
import { apply } from "./apply";

export function div(
  a: AutoMovieScalarJet2,
  b: AutoMovieScalarJet2,
): AutoMovieScalarJet2 {
  return mul(
    a,
    apply(b, 1 / b[0], -1 / (b[0] * b[0]), 2 / (b[0] * b[0] * b[0])),
  );
}
