/** The placed track or a named action on it. Cycles and ambiguity refuse. */
export interface IAutoMovieMotionMovementOccurrence {
  readonly type: "occurrence";
  readonly performer: string;
  readonly action?: string;
  /** Require a specific output when an action publishes multiple movements. */
  readonly output?: string;
}
