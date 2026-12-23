/** Lock whose hair is bound: a loc, a twist or a braid. */
export interface IAutoMovieHumanHairRope {
  /**
   * Strands laid about each other: one is a loc, two are a twist and three or
   * more a braid.
   *
   * @type uint32
   * @minimum 1
   * @maximum 9
   */
  strands: number;

  /**
   * Thickness of the whole rope, millimetres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Way along the rope in which a strand returns to its place, millimetres. A
   * loc has none and ignores it.
   *
   * @exclusiveMinimum 0
   */
  pitch: number;
}
