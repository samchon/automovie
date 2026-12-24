/** Which pass of the cycle around a statement is meant. */
export interface IPassChoice {
  /** Number of the pass, a negative one counted from the last. */
  readonly pass?: number;

  /** Passes later than that of the reader. */
  readonly later?: number;
}
