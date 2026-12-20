import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** Invocation-local inputs for selected emitted vertices. Never retained by an answer. */
export interface IConstructionVertexTrace {
  /** Sparse row queries and deferred triangles share one owner compilation. */
  read?: (raw: number) => IAutoMovieConstructionRealization.IVertex | null;
  readonly authorities: IAutoMovieSolidSurface[];
  readonly sources: WeakMap<IAutoMovieSolidSurface, IAutoMovieConstructionNode>;
  /** The index used by final body publication itself. */
  readonly boundary: Map<number, number>;
}
