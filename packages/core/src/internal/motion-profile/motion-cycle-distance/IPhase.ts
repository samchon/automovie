/** One phase of the profile with the turns it carries. */
export interface IPhase {
  /** The phase's first second. */
  start: number;

  /** Turns over the first seconds of the phase, by `t` from its start. */
  turns: (t: number) => number;

  /** Turns completed at its start. */
  before: number;

  /** Turns completed at its end. */
  after: number;

  /** Latest phase end reached at or before it, for first-arrival lookup. */
  end: number;
}
