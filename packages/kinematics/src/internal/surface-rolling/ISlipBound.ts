/** How far a round side slips over the other one while both touch. */
export interface ISlipBound {
  /** Metres that the slip exceeds at no second. */
  readonly most: number;

  /** A second within the part of the time that adds the most to it. */
  readonly fastest: number;
}
