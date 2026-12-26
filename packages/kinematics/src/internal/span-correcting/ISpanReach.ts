/** What the solve of one span can read. */
export interface ISpanReach {
  /** Bodies whose movement it can read. */
  readonly bodies: ReadonlySet<number>;

  /** The last second of the span itself or of a moment that its statements keep. */
  readonly end: number;
}
