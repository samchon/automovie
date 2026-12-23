import type { IAutoMovieMeshSweep } from "../../geometry/sweep/IAutoMovieMeshSweep";

/**
 * A drawn surface of sections carried along a spine in the part's frame: a
 * racket's strip, a rail, a horn. It has no mass and no collider.
 *
 * @todo Waits for the engine to run a body along the spine of a swept surface.
 *   Then one section swept along that spine replaces this type.
 */
export interface IAutoMovieModelShapeSweep extends IAutoMovieMeshSweep.IProps {
  /** Discriminator. */
  type: "sweep";
}
