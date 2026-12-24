/**
 * Measured residual, constraint slack and solver counts at a refusal or
 * undecided stop. All fields are plain data so memos can retain them.
 *
 * @todo Waits for the engine to report a failed constraint with its frames,
 *   interval, value and bound. Then that finding replaces the human law here.
 */
export interface IAutoMovieSolverWitness {
  /** Film second where the limiting constraint was measured, when timed. */
  readonly filmSecond?: number;

  /** Named task, contact, site, joint or invariant that limited the solve. */
  readonly task: string;

  /** Measured position residual in metres, absent when non-positional. */
  readonly positionMetres?: number;

  /** Measured orientation residual in radians, absent when non-angular. */
  readonly orientationRadians?: number;

  /** Worst joint range excess in degrees, absent when not joint-limited. */
  readonly romExcessDegrees?: number;

  /** Signed support hull margin in metres (positive inside), when applicable. */
  readonly supportMarginMetres?: number;

  /** Measured limiting quantity in `unit`. */
  readonly measured?: number;

  /** Admitted limit in `unit`. */
  readonly bound?: number;

  /** Unit of `measured`, `bound` and `signedSlack` (e.g. "m", "rad", "deg", "s"). */
  readonly unit?: string;

  /** Signed slack in `unit` (positive inside the bound, negative outside). */
  readonly signedSlack?: number;

  /** Outer solver iterations completed before stopping. */
  readonly iterations?: number;

  /** Final trust-region gain ratio, or null when no trial step evaluated it. */
  readonly gainRatio?: number | null;

  /**
   * The other requirements that oppose the named task where the solve stopped,
   * strongest first. A solve that names none leaves this absent.
   */
  readonly conflicts?: readonly IAutoMovieSolverWitness.IConflict[];

  /** Film seconds the solve covered; absent when it is not timed. */
  readonly interval?: IAutoMovieSolverWitness.IInterval;
}

/** Companion types of {@link IAutoMovieSolverWitness}. */
export namespace IAutoMovieSolverWitness {
  /** A requirement that cannot be met together with the witness's task. */
  export interface IConflict {
    /** The task, contact, site, joint or invariant. */
    readonly task: string;

    /** Film second where it opposes; absent when it is not timed. */
    readonly filmSecond?: number;
  }

  /** A span of film seconds. */
  export interface IInterval {
    /** First film second. */
    readonly start: number;

    /** Last film second. */
    readonly end: number;
  }
}
