/** How far the two ports of a guide part over the whole travel between them. */
export interface IGuideSeparation {
  /** Greatest distance found, in metres. The ports reach it. */
  readonly greatest: number;

  /** Distance in metres that the ports never exceed. */
  readonly bound: number;

  /**
   * Whether the bound is no more than the asked gap, or the greatest distance is more than it
   * and lies within a hundredth of a millimetre and half a percent of the bound. Otherwise the
   * search ended before that.
   */
  readonly settled: boolean;

  /** How many poses were looked at. */
  readonly poses: number;
}
