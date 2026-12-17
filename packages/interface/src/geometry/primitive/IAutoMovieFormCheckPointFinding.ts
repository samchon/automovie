import type { IAutoMovieMeshWinding } from "../mesh/IAutoMovieMeshWinding";
import type { IAutoMovieFormCheck } from "./IAutoMovieFormCheck";
import type { IAutoMovieVector3 } from "./IAutoMovieVector3";

/** A point that is not solid, or not empty, as expected. */
export interface IAutoMovieFormCheckPointFinding {
  /**
   * The failed field: `solid` points must be inside, `empty` ones neither
   * inside nor on the surface.
   */
  field: "solid" | "empty";

  /** What was measured. */
  subject: IAutoMovieFormCheck.Subject;

  /** The point's position in its field's list. */
  index: number;

  /** The point in model metres. */
  point: IAutoMovieVector3;

  /** The winding query's answer at the point. */
  measured: IAutoMovieMeshWinding;
}
