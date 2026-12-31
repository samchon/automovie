/** Base of one breast on the rib cage, from its foremost point. Its width counts in one unit and its height in another one. */
export interface IHumanBreastBase {
  /** Half of the width of the base. */
  readonly half: number;
  /** Down to the fold. */
  readonly fold: number;
  /** Up to where the breast leaves the chest. */
  readonly upper: number;
  /** Percentage of peak projection halfway up the upper meridian. */
  readonly fullness?: number;
  /** Lower pole descent in millimetres at its maximum. */
  readonly sag?: number;
}
