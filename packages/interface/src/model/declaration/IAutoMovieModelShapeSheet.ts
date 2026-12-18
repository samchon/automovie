import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";

/**
 * A drawn flat surface in the plane of local X and Y, facing `+Z`: a pool's
 * water, a painted marking. It has no mass and no collider.
 *
 * It may lie flush on another part's face, raised by nothing: it is drawn over
 * that face, as its material's `decal` states.
 */
export interface IAutoMovieModelShapeSheet {
  /** Discriminator. */
  type: "sheet";

  /** Its outline in order round it. */
  outline: readonly IAutoMovieModelOutlinePoint[];

  /**
   * Outlines of the openings inside it, each in order round it, such as the
   * middle of a printed ring; none when absent.
   */
  holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[];
}
