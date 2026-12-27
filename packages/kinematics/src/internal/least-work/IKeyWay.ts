/** The straight way from one key to the next. */
export interface IKeyWay {
  /** Its length: metres, degrees or the unit of a channel. */
  readonly size: number;

  /** Give the value at a share of the way and its change with the share. */
  readonly read: (
    share: number,
  ) => { readonly value: readonly number[]; readonly slope: readonly number[] };
}
