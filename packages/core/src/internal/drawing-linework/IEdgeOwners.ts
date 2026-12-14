import type { IAutoMovieDrawingEdge } from "@automovie/interface";

/*
 * How many triangles facing toward and away from the viewer share one edge.
 */
export interface IEdgeOwners {
  edge: IAutoMovieDrawingEdge;
  front: number;
  back: number;
}
