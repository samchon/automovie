import type { IAutoMovieVector3 } from "@automovie/interface";

/** Posed joint-only culling sphere computed by `computePoseEnvelope`. */
export interface ISkinEnvelopeResult {
  readonly center: IAutoMovieVector3;
  readonly radius: number;
  readonly leastAlignment: number;
}
