/** When something holds: from one group up to, but not in, a later one. */
export interface IGroupSpan {
  /** Group at which it begins. */
  readonly from: number;

  /** Group at which it ends. */
  readonly to: number;

  /** Whether it is a single moment. Then both groups are the same and it holds there. */
  readonly single: boolean;
}
