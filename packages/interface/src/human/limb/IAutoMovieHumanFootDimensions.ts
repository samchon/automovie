/** Dimensions of one foot, measured standing. */
export interface IAutoMovieHumanFootDimensions {
  /**
   * Lateral malleolus height: the lateral malleolus landmark, the most
   * laterally prominent point of the fibula's lower end, above the standing
   * surface, millimetres (ANSUR II; women 62.7, SD 5.1, men 72.9, SD 5.7).
   *
   * @exclusiveMinimum 0
   */
  ankleHeight: number;

  /**
   * Foot length: the back of the heel to the tip of the longest toe,
   * millimetres (ISO 8559-1 5.5.5; ANSUR II women 246.3, SD 12.4, men 271.2, SD
   * 13.1).
   *
   * @exclusiveMinimum 0
   */
  footLength: number;

  /**
   * Foot breadth: the maximum breadth across the metatarsal heads, millimetres
   * (ISO 8559-1 5.5.6; ANSUR II women 92.7, SD 4.8, men 101.9, SD 5.2).
   *
   * @exclusiveMinimum 0
   */
  footBreadth: number;
}
