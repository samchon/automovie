import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";

/**
 * A drawn flat surface in the plane of local X and Y, facing `+Z`: a pool's
 * water, a painted marking. It has no mass and no collider.
 */
export interface IAutoMovieModelShapeSheet {
  /** Discriminator. */
  type: "sheet";

  /** Its outline in order round it. */
  outline: readonly IAutoMovieModelOutlinePoint[];
}
