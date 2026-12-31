import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** Place a frame on a station of a straight outer edge at mid-depth. */
export function declareProjectEdge(
  edge: IAutoMoviePartLeaf.IEdge["edge"],
  at: IAutoMoviePartLeaf.IEdge["at"],
  axes?: IAutoMoviePartLeaf.IEdge["axes"],
): IAutoMoviePartLeaf.IEdge {
  return { type: "edge", edge, at, ...(axes !== undefined ? { axes } : {}) };
}
