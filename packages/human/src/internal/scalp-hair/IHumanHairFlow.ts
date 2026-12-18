/** Styled launch and lengths of one cut on the scalp. */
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

  /**
   * How far the hair stands up instead of falling.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly spike: number;

  /** Canopy lift, metres. */
  readonly loft: number;

  /** Length over the crown as a multiple of the length at the sides. */
  readonly top: number;

  /** Length over the back of the head as a multiple of the length at the sides. */
  readonly back: number;
}
