/** The least time between two named instants. */
export interface IMotionSpan {
  /** The instant it runs from. */
  from: string;

  /** The instant it runs to. */
  to: string;

  /** Seconds the later instant follows the earlier by, at least. */
  seconds: number;
}
