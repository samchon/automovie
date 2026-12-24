/**
 * The stroke a crew rows: World Rowing's catch, drive, finish and recovery. The
 * hull's sheet says how its oars are built and rigged; this says what is done
 * with them.
 *
 * Through the drive the blade is covered, its upper edge at the water. Through
 * the recovery it travels clear. A feathering blade turns flat as it rises and
 * square again before the catch. Where two handles overlap, the upper hand
 * passes over the other without touching it (British Rowing, The Perfect
 * Stroke, "Crossover"). A stroke its oars' joints cannot reach is refused.
 *
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
export interface IAutoMovieMotionRowing {
  /**
   * The distance the boat covers each stroke, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly stroke: number;

  /**
   * The sweep at the catch, degrees toward the bow from square. The oarlock's
   * own limit where that is less.
   *
   * @exclusiveMinimum 0
   */
  readonly catch: number;

  /**
   * The sweep at the finish, degrees toward the stern from square. The
   * oarlock's own limit where that is less.
   *
   * @exclusiveMinimum 0
   */
  readonly finish: number;

  /** The sweep over which the blade enters and leaves the water. */
  readonly slip: IAutoMovieMotionRowing.ISlip;

  /** The drive's share of the cycle by stroke rate. */
  readonly rhythm: IAutoMovieMotionRowing.IRhythm;

  /**
   * Height of the blade's lowest point above the water on the recovery, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly clearance: number;

  /** How sliding seats move in the stroke; required by a hull that has them. */
  readonly slide?: IAutoMovieMotionRowing.ISlide;
}

/** Parts of {@link IAutoMovieMotionRowing}. */
export namespace IAutoMovieMotionRowing {
  /** The sweep a blade travels while it enters and leaves the water. */
  export interface ISlip {
    /**
     * After the catch, degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly catch: number;

    /**
     * Before the finish, degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly finish: number;
  }

  /**
   * The drive's share of the stroke cycle, linear in the stroke rate inside a
   * measured range and held at its ends outside it.
   */
  export interface IRhythm {
    /** The share per stroke a minute. */
    readonly slope: number;

    /** The share at zero strokes a minute. */
    readonly intercept: number;

    /** The least stroke rate of the measured range, strokes a minute. */
    readonly minimum: number;

    /** The greatest stroke rate of the measured range, strokes a minute. */
    readonly maximum: number;
  }

  /** The seats' timing on the stroke. */
  export interface ISlide {
    /**
     * A partial stroke on the rail, in metres from the zero of each seat joint.
     * The catch must precede the finish. Absent for the full slide from zero
     * to each seat's upper limit.
     */
    readonly travel?: {
      /** @minimum 0 */
      readonly catch: number;
      /** @exclusiveMinimum 0 */
      readonly finish: number;
    };

    /**
     * Share of the drive at which each seat reaches its greatest travel.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly driveEnd: number;

    /**
     * Share of the recovery at which the seats begin to return.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly recoveryStart: number;
  }
}
