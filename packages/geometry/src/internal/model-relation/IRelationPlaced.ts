import type { IAutoMovieVector3 } from "@automovie/interface";

/** A solid's points in the frame that a relation is measured in. */
export interface IRelationPlaced {
  readonly points: readonly IAutoMovieVector3[];
  readonly radius: number;
}
