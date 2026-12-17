/** Share of a cut's guides to draw and how much wider to draw them. */
export interface IHumanHairDetail {
  /**
   * Share of the guides.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly density: number;

  /**
   * Factor on the width of every drawn guide.
   *
   * @minimum 1
   */
  readonly width: number;
}
