/** Measures of one person's trunk or limb in millimetres. */
export interface IHumanLimbMeasures {
  /** Tape round the skin at each station of the form. */
  readonly girths: readonly number[];
  /** Height of each swelling over the skin round it. A hollow is negative. */
  readonly swellings: Readonly<Record<string, number>>;
}
