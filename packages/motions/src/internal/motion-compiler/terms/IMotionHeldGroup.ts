/** Bodies whose terms are solved together while contacts hold them together. */
export interface IMotionHeldGroup {
  /** Subjects of its performers and moved props, in the film's order. */
  readonly members: readonly string[];

  /** Film second it forms. */
  readonly start: number;

  /** Film second it last holds. */
  readonly end: number;
}
