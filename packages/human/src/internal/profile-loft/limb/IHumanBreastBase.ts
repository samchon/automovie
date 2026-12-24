/** Base of one breast on the rib cage, from its foremost point. Its width counts in one unit and its height in another one. */
export interface IHumanBreastBase {
  /** Half of the width of the base. */
  readonly half: number;
  /** Down to the fold. */
  readonly fold: number;
  /** Up to where the breast leaves the chest. */
  readonly upper: number;
}
