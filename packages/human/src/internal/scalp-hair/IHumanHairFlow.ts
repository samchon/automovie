/** Styled launch of one cut on the scalp. */
export interface IHumanHairFlow {
  /**
   * Offset of the parting toward the wearer's left as a share of the head's
   * half breadth, or null without a parting.
   */
  readonly part: number | null;

  /**
   * Strength of the comb away from the parting.
   *
   * @minimum 0
   */
  readonly sweep: number;
}
