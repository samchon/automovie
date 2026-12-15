import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";

/** Add a fixed/turning relief's first-order displacement to `(p, s, t)` in place. */
export function applyReliefDirectionDisplacement1(
  value: {
    p: AutoMovieVector3Tuple;
    s: AutoMovieVector3Tuple;
    t: AutoMovieVector3Tuple;
  },
  e: AutoMovieVector3Tuple,
  e1: AutoMovieVector3Tuple,
  h0: number,
  h1: number,
  h2: number,
): void {
  value.p = AutoMovieCoreSolidVector.sum(
    value.p,
    AutoMovieCoreSolidVector.scale(e, h0),
  );
  value.s = AutoMovieCoreSolidVector.sum(
    value.s,
    AutoMovieCoreSolidVector.scale(e, h1),
  );
  value.t = AutoMovieCoreSolidVector.sum(
    AutoMovieCoreSolidVector.sum(
      value.t,
      AutoMovieCoreSolidVector.scale(e, h2),
    ),
    AutoMovieCoreSolidVector.scale(e1, h0),
  );
}
