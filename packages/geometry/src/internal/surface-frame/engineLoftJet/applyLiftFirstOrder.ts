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
  const jp: AutoMovieVector3Tuple = jet.p;
  const js: AutoMovieVector3Tuple = jet.s;
  const jt: AutoMovieVector3Tuple = jet.t;
  const w00: number = w0[0];
  const w01: number = w0[1];
  const w02: number = w0[2];
  jet.p = [
    0 + jp[0] + w00 * h0Value,
    0 + jp[1] + w01 * h0Value,
    0 + jp[2] + w02 * h0Value,
  ];
  jet.s = [
    0 + js[0] + w00 * h1Value + w1[0] * h0Value,
    0 + js[1] + w01 * h1Value + w1[1] * h0Value,
    0 + js[2] + w02 * h1Value + w1[2] * h0Value,
  ];
  jet.t = [
    0 + jt[0] + w00 * h0Phase,
    0 + jt[1] + w01 * h0Phase,
    0 + jt[2] + w02 * h0Phase,
  ];
}
