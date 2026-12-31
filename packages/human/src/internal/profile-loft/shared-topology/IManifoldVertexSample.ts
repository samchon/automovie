import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Vertex sample produced when populating a grid or branch ring. */
export interface IManifoldVertexSample {
  readonly pos: AutoMovieVector3Tuple;
  readonly owner: number;
  readonly station: number;
  readonly share: number;
  /** Half the vector from the solid transverse section to the free gap. */
  readonly webFibre?: AutoMovieVector3Tuple;
}
