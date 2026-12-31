/**
 * A thin strip that narrows, bends and twists along a midrib: a leaf, a petal, a
 * feather or a blade of grass.
 *
 * It grows from its base along `+Y` with its upper face to `+Z` and its width
 * along X. Its texture `v` runs from 0 at the base to 1 at the tip. It is a drawn
 * surface without mass or collider.
 */
export interface IAutoMovieModelShapeBlade {
  /** Discriminator. */
  type: "blade";

  /**
   * Length along its midrib, metres. Bending keeps it.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * Full widths from the base at 0 to the tip at 1, in rising order and linear
   * between. Only the base and the tip may have none.
   *
   * @minItems 2
   */
  widths: readonly IAutoMovieModelShapeBlade.IWidth[];

  /**
   * Angle from the midrib's direction at the base to the one at the tip, degrees,
   * along a circular arc. Positive bends away from the upper face, as weight
   * bends a leaf.
   */
  bend: number;

  /**
   * Rise of the upper face `x` metres beside the midrib, over `x²`, per metre;
   * none when absent. Positive makes a trough.
   */
  cup?: number;

  /** Longitudinal recess centred on the midrib. Omit for a continuous upper face. */
  readonly fuller?: IAutoMovieModelShapeBlade.IFuller;

  /** Turn of the tip about the midrib against the base, degrees; none when absent. */
  twist?: number;

  /**
   * Draws it once more, turned a quarter turn about its midrib at its base, so a
   * card that carries a sprig's image shows from every side. Its area stays that
   * of one. Once when absent.
   */
  crossed?: boolean;

  /**
   * Rows of faces along it.
   *
   * @type uint32
   * @minimum 1
   */
  rows: number;
}
export namespace IAutoMovieModelShapeBlade {
  /** Recess across the local section of a drawn strip. */
  export interface IFuller {
    /**
     * Fraction of the section width occupied by the recess.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly width: number;
    /**
     * Maximum inward displacement in metres, zero at a collapsed section.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
  }

  /** The width at a place along the blade. */
  export interface IWidth {
    /**
     * Share of the length from the base.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Full width there, metres.
     *
     * @minimum 0
     */
    width: number;
  }
}
