import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";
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
  jet.p = AutoMovieCoreSolidVector.sum(
    jet.p,
    AutoMovieCoreSolidVector.scale(w0, h0Value),
  );
  jet.s = AutoMovieCoreSolidVector.sum(
    jet.s,
    AutoMovieCoreSolidVector.scale(w0, h1Value),
    AutoMovieCoreSolidVector.scale(w1, h0Value),
  );
  jet.t = AutoMovieCoreSolidVector.sum(
    jet.t,
    AutoMovieCoreSolidVector.scale(w0, h0Phase),
  );
}
