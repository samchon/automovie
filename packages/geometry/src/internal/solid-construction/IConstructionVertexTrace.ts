import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** Invocation-local inputs for selected emitted vertices. Never retained by an answer. */
export interface IConstructionVertexTrace {
  /** Sparse row queries and deferred triangles share one owner compilation. */
  read?: (raw: number) => IAutoMovieConstructionRealization.IVertex | null;
  /** The declaration node that made each surface of the realized body. */
  readonly sources: Map<IAutoMovieSolidSurface, IAutoMovieConstructionNode>;
  /** The index used by final body publication itself. */
  readonly boundary: Map<number, number>;
}
