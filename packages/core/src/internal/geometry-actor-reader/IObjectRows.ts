/** One projected object row and where each consumer finds its channels. */
export interface IObjectRows {
  /** Read the row of every requested channel the shot animates. */
  readonly read: (t: number) => (number[] | undefined)[];

  /** Per consumer, each key's row slot, or -1 for a key the shot never animates. */
  readonly slots: readonly (readonly number[])[];
}
