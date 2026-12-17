/** Circular helix that one curl class superimposes on a combed guide. */
export interface IHumanHairHelix {
  /**
   * Radius about the guide, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Advance along the guide per turn, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly pitch: number;
}
