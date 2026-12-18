/**
 * When a condition on the finished film holds and when it is broken. A
 * condition that could not be judged, because a subject is missing or its
 * movement was refused, has findings in place of a verdict.
 */
export interface IAutoMovieMotionConditionVerdict {
  /** Where it holds in full, in time order; empty when it never does. */
  readonly holds: readonly IAutoMovieMotionConditionVerdict.IInterval[];

  /** Where it is broken, by first second; empty when it holds throughout. */
  readonly breaches: readonly IAutoMovieMotionConditionVerdict.IBreach[];
}

/** Parts of {@link IAutoMovieMotionConditionVerdict}. */
export namespace IAutoMovieMotionConditionVerdict {
  /** A stretch of the film, both ends included. */
  export interface IInterval {
    /** The first film second. */
    readonly from: number;

    /** The last film second. */
    readonly to: number;
  }

  /** One stretch in which one body, pair or joint breaks the condition. */
  export interface IBreach extends IInterval {
    /** The subject at fault; the earlier-listed mover of a pair. */
    readonly subject: string;

    /**
     * The other mover or fixed body of a pair, the link of a joint or of a
     * support. Absent for a heading.
     */
    readonly other?: string;

    /** The film second of the worst reading in the stretch. */
    readonly seconds: number;

    /**
     * The worst reading: degrees off the aim, metres between two footprints
     * less both radii, metres gone along the support's way relative to it, or
     * the joint's value in its own unit.
     */
    readonly measured: number;

    /**
     * What the condition asks in the same unit: the half angle, the pair's
     * larger margin, 0 metres, or the joint's stated value.
     */
    readonly required: number;
  }
}
