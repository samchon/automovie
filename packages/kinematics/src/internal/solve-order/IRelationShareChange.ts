/** A share that goes smoothly from one side to the other between two moments. */
export interface IRelationShareChange {
  /** Number of the moment at which the change begins. */
  readonly from: number;

  /** Number of the moment at which it is over. */
  readonly to: number;

  /**
   * Whether the share grows from 0 to 1, by `3u^2 - 2u^3` of the time between both.
   * Else it falls from 1 to 0 by the rest.
   */
  readonly rises: boolean;
}
