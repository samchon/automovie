import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * A round bar bent into a circle about local Y: a hoop, a gymnast's ring, a loop
 * of rope.
 *
 * Without `sides`, each segment is a round bar from one point of the circle to
 * the next. With `sides`, the bar is a regular polygon across, and each segment
 * is one convex cell that fills the corner to the next. Segments run from `+X`
 * toward `+Z`.
 *
 * Follows `torus` of OpenJSCAD's `primitives/torus.js`.
 */
export interface IAutoMovieModelShapeTorus {
  /** Discriminator. */
  type: "torus";

  /**
   * Radius of the circle the bar's centre follows, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Radius of the bar, metres, to its corners when it has `sides`.
   *
   * @exclusiveMinimum 0
   */
  tube: number;

  /**
   * Flat sides of the bar; round when absent.
   *
   * @type uint32
   * @minimum 3
   */
  sides?: number;

  /**
   * Straight segments over `arc`. Absent, the fewest that stay within a millimetre
   * of the circle and turn at most 20 degrees from one to the next, with a multiple
   * of four to a whole turn.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;

  /** Part of the circle the bar covers; the whole circle from `+X` when absent. */
  arc?: IAutoMovieModelShapeTube.IArc;

  /** Where the straight segments take `radius`, as a tube states it. */
  radii?: "vertex" | "face";

  /**
   * Adds hemispherical ends to every bar, which fill the corners between them;
   * flat when absent. Only a bar without `sides` has them.
   */
  round?: boolean;

  /**
   * Repeats the circle in whole turns that lie one on another along local `+Y`,
   * as a coiled rope does. The first turn is the one at the part's origin.
   */
  winds?: IAutoMovieModelShapeTorus.IWinds;
}
export namespace IAutoMovieModelShapeTorus {
  /** Stacked circular turns. The compiler checks the available length. */
  export interface IWinds {
    /**
     * Authored whole turns. Omit the coil part for zero turns.
     *
     * @type uint32
     * @minimum 1
     */
    turns: number;

    /**
     * Length of the whole rope along its centre, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The other parts made of the same rope, whose lengths along their centres it
     * has already spent: struts and toruses.
     */
    after?: readonly string[];
  }
}
