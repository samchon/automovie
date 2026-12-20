/** The object-motion channels of one compiled shot, read by chosen places. */
export interface IShotObjects {
  /** Channel keys in sequence place order. */
  readonly keys: readonly string[];

  /**
   * Bind a reader of the given sequence places. Its row follows `places`, and
   * a shot whose sequence failed to prepare refuses on every read.
   */
  project(places: readonly number[]): (t: number) => (number[] | undefined)[];
}
