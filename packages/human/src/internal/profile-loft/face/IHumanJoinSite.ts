import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Addresses of a point on the generating rings, before contour correction. */
export interface IHumanJoinSite {
  readonly point: AutoMovieVector3Tuple;
  readonly station: number;
  readonly share: number;
}
