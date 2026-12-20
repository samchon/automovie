import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ISurfaceJet1 } from "./ISurfaceJet1";

/**
 * Add the first-order lift contribution `(h w, h_s w + h w', h_t w)` to a
 * world surface jet using the exact operation order shared by `lift` and
 * `sampler1`.
 */
export function applyLiftFirstOrder(
  jet: ISurfaceJet1,
  w0: AutoMovieVector3Tuple,
  w1: AutoMovieVector3Tuple,
  h0Value: number,
  h1Value: number,
  h0Phase: number,
): void {
  jet.p = AutoMovieGeometrySolidVector.sum(
    jet.p,
    AutoMovieGeometrySolidVector.scale(w0, h0Value),
  );
  jet.s = AutoMovieGeometrySolidVector.sum(
    jet.s,
    AutoMovieGeometrySolidVector.scale(w0, h1Value),
    AutoMovieGeometrySolidVector.scale(w1, h0Value),
  );
  jet.t = AutoMovieGeometrySolidVector.sum(
    jet.t,
    AutoMovieGeometrySolidVector.scale(w0, h0Phase),
  );
}
