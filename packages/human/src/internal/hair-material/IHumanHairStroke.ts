/** One triangular optical clump in card UV space. The tip lies over the base midpoint. */
export interface IHumanHairStroke {
  /**
   * Left edge at the root.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly left: number;

  /**
   * Right edge at the root, strictly beyond the left edge.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly right: number;

  /**
   * Fraction of guide length reached by the tip.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly tip: number;
}
