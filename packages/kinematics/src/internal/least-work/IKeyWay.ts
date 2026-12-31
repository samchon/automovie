/** The straight way from one key to the next. */
export interface IKeyWay {
  /** Its length: metres, degrees or the unit of a channel. */
  readonly size: number;

  /** Give the value at a share of the way and its change with the share. */
  readonly read: (
    share: number,
  ) => { readonly value: readonly number[]; readonly slope: readonly number[] };

  /**
   * Bound the first to fourth rate of the value by those of the share. The first number of either row
   * is a length of the value and does not count.
   */
  readonly rates: (share: Float64Array) => Float64Array;
}
