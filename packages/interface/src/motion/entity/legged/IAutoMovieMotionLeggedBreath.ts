/**
 * An animal's breathing: the ribcage swelling and the nostrils flaring under
 * whatever else it does.
 *
 * Depths are metres of the ribcage's radius and rates breaths a minute.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieMotionLeggedBreath {
  /** The part that swells. */
  readonly ribcage: string;

  /** The parts that flare; none when absent. */
  readonly nostrils?: readonly string[];

  /** The breath at rest. */
  readonly rest: IAutoMovieMotionLeggedBreath.IBreath;

  /**
   * Gaits whose strides carry one breath each, fullest at a foot's landing, and
   * that breath's depth. Every gait breathes by its own clock when absent.
   */
  readonly coupled?: {
    /** The gaits. */
    readonly gaits: readonly string[];

    /** The foot at whose landing the ribcage is fullest. */
    readonly effector: string;

    /** Metres of radius. */
    readonly depth: number;
  };

  /** The rate at which the nostrils flare fully, and the share they widen by. */
  readonly flare?: { readonly rate: number; readonly widen: number };

  /** The efforts it recovers from, in film order; none when absent. */
  readonly efforts?: readonly IAutoMovieMotionLeggedBreath.IEffort[];
}

/** Breaths of {@link IAutoMovieMotionLeggedBreath}. */
export namespace IAutoMovieMotionLeggedBreath {
  /** How fast and how deep. */
  export interface IBreath {
    /**
     * Breaths a minute.
     *
     * @exclusiveMinimum 0
     */
    readonly rate: number;

    /**
     * Metres of radius.
     *
     * @minimum 0
     */
    readonly depth: number;
  }

  /** The breath an effort leaves, falling back to rest. */
  export interface IEffort extends IBreath {
    /** The film second the effort ends. */
    readonly start: number;

    /**
     * Seconds it takes to breathe at rest again.
     *
     * @exclusiveMinimum 0
     */
    readonly duration: number;
  }
}
