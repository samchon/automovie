import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";

/** Add a bearing relief's first-order displacement to `(p, s, t)` in place. */
export function applyReliefBearingDisplacement1(
  value: {
    p: AutoMovieVector3Tuple;
    s: AutoMovieVector3Tuple;
    t: AutoMovieVector3Tuple;
  },
  e: AutoMovieVector3Tuple,
  es: AutoMovieVector3Tuple,
  et: AutoMovieVector3Tuple,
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
    AutoMovieCoreSolidVector.scale(es, h0),
  );
  value.t = AutoMovieCoreSolidVector.sum(
    value.t,
    AutoMovieCoreSolidVector.scale(e, h2),
    AutoMovieCoreSolidVector.scale(et, h0),
  );
}
