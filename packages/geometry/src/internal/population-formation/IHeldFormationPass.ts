/** The part of one segment that a span of seconds passes through. */
export interface IHeldFormationPass {
  /** Number of the segment in its sequence. */
  readonly index: number;

  /** Second from which the span follows it, or null when it takes over inside the span. */
  readonly from: number | null;

  /** Second up to which the span follows it, or null when it ends inside the span. */
  readonly to: number | null;
}
