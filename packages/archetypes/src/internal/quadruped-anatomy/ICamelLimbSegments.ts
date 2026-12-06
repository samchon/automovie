export interface ICamelLimbSegments {
  /**
   * Shoulder-elbow, elbow-carpus, carpus-fetlock and reported fore digit.
   */
  fore: readonly [number, number, number, number];

  /**
   * Hip-stifle, stifle-tarsal, tarsal-fetlock and reported hind digit.
   */
  hind: readonly [number, number, number, number];
}
