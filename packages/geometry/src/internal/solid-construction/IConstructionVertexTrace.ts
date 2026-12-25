import type { IAutoMovieConstructionNode } from "@automovie/interface";

import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/** Invocation-local inputs for selected emitted vertices. Never retained by an answer. */
export interface IConstructionVertexTrace {
  /** Sparse row queries and deferred triangles share one owner compilation. */
  read?: (raw: number) => IAutoMovieGeometryRealization.IVertex | null;
  /** The declaration node that made each surface of the realized body. */
  readonly sources: Map<IAutoMovieSolidSurface, IAutoMovieConstructionNode>;
  /** The index used by final body publication itself. */
  readonly boundary: Map<number, number>;
}
