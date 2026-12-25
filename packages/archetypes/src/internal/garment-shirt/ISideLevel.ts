/** A stated level on the side seam. */
export interface ISideLevel {
  /** What its figures are named after the side, as `level0`. */
  readonly id: string;
  /** The run of the side seam that goes up from it. */
  readonly run: string;
  /** Height between it and the level above it, or the underarm. */
  readonly above: number;
  /** Height between it and the level below it, or the hem. */
  readonly below: number;
}
