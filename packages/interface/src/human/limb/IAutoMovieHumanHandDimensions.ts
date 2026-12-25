/** Dimensions of one hand. */
export interface IAutoMovieHumanHandDimensions {
  /**
   * Hand length: the wrist crease at stylion to the tip of the middle finger,
   * millimetres (ANSUR II hand length; women 181.1, SD 10.1, men 193.3, SD
   * 9.9).
   *
   * @exclusiveMinimum 0
   */
  handLength: number;

  /**
   * Hand breadth across the heads of the second to fifth metacarpals,
   * millimetres (ANSUR II hand breadth; women 78.2, SD 3.8, men 88.3, SD 4.4).
   *
   * @exclusiveMinimum 0
   */
  handBreadth: number;

  /**
   * Palm length: stylion to the palmar crease at the base of the middle finger,
   * millimetres, as ANSUR II measures it (women 108.7, SD 5.9, men 116.5, SD
   * 6.2). It sets where the fingers begin: of two hands of one length, the one
   * with the longer palm has its knuckles farther from the wrist and shorter
   * fingers. The endpoint is the skin crease and no joint, so the knuckles keep
   * the place that they have beside the crease in the average hand.
   *
   * @exclusiveMinimum 0
   */
  palmLength: number;

  /**
   * Thumb length: the crease at the base of the thumb, over its
   * metacarpophalangeal joint, to the tip, millimetres, as the 1977 US child
   * survey measures it.
   *
   * @exclusiveMinimum 0
   */
  thumbLength: number;
}
