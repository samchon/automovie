import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** One locally evaluated, not yet published sampling point. */
export interface IAutoMovieGridSolidMeshSample {
  /** Copied world point. */
  point: AutoMovieVector3Tuple;

  /** Its owner-local chart. */
  chart: Readonly<AutoMovieVector2Tuple>;
}
