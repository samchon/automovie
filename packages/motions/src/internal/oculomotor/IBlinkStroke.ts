/** One closure of the lids: the seconds down, shut and back. */
export interface IBlinkStroke {
  /** Seconds in which the lids close. */
  readonly close: number;

  /** Seconds they stay shut. */
  readonly dwell: number;

  /** Seconds in which they open. */
  readonly open: number;
}
