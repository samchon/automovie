import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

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
  value.p = AutoMovieGeometrySolidVector.sum(
    value.p,
    AutoMovieGeometrySolidVector.scale(e, h0),
  );
  value.s = AutoMovieGeometrySolidVector.sum(
    value.s,
    AutoMovieGeometrySolidVector.scale(e, h1),
    AutoMovieGeometrySolidVector.scale(es, h0),
  );
  value.t = AutoMovieGeometrySolidVector.sum(
    value.t,
    AutoMovieGeometrySolidVector.scale(e, h2),
    AutoMovieGeometrySolidVector.scale(et, h0),
  );
}
