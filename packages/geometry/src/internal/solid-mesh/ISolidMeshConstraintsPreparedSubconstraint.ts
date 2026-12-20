import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Endpoints and closed bounds in a subconstraint's own cover image. */
export interface ISolidMeshConstraintsPreparedSubconstraint {
  a: Readonly<AutoMovieVector2Tuple>;
  b: Readonly<AutoMovieVector2Tuple>;
  target: Readonly<AutoMovieVector2Tuple>;
  turn: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}
