/** The values and the rates of the parts of a coordinate that several joints may divide. */
export interface IDivided {
  /** Their values. */
  readonly values: readonly number[];

  /** Their rates. */
  readonly rates: readonly number[];
}
