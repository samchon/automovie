import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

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
  value.p = AutoMovieGeometrySolidVector.sum(
    value.p,
    AutoMovieGeometrySolidVector.scale(e, h0),
  );
  value.s = AutoMovieGeometrySolidVector.sum(
    value.s,
    AutoMovieGeometrySolidVector.scale(e, h1),
  );
  value.t = AutoMovieGeometrySolidVector.sum(
    AutoMovieGeometrySolidVector.sum(
      value.t,
      AutoMovieGeometrySolidVector.scale(e, h2),
    ),
    AutoMovieGeometrySolidVector.scale(e1, h0),
  );
}
