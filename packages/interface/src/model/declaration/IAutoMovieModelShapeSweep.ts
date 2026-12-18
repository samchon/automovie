import type { IAutoMovieMeshSweep } from "../../geometry/sweep/IAutoMovieMeshSweep";

/**
 * A drawn surface of sections carried along a spine in the part's frame: a
 * racket's strip, a rail, a horn. It has no mass and no collider.
 */
export interface IAutoMovieModelShapeSweep extends IAutoMovieMeshSweep.IProps {
  /** Discriminator. */
  type: "sweep";
}
