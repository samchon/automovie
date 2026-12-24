import type { IAutoMovieMotionTarget } from "../target/IAutoMovieMotionTarget";

/**
 * One person's gaze alternating between targets on the film clock.
 *
 * Each span opens on its first target and takes the others in order, over and
 * over, until it ends. Each dwell is drawn from the person's seeded stream.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionGazeAlternation {
  /** A seeded alternation of gaze between targets. */
  readonly type: "gazeAlternation";

  /** The person whose gaze it is. */
  readonly subject: string;

  /** The spans in film order, without overlap. */
  readonly spans: readonly IAutoMovieMotionGazeAlternation.ISpan[];
}

/** The parts of {@link IAutoMovieMotionGazeAlternation}. */
export namespace IAutoMovieMotionGazeAlternation {
  /** A stretch of film over which the same targets alternate. */
  export interface ISpan {
    /**
     * Film second the span starts.
     *
     * @minimum 0
     */
    readonly start: number;

    /**
     * Film second the span ends, strictly after `start`.
     *
     * @exclusiveMinimum 0
     */
    readonly end: number;

    /**
     * An id unique among the spans. The span's draws then replay when another
     * span changes. Spans without one share a stream.
     */
    readonly anchor?: string;

    /**
     * What the gaze rests on, in order.
     *
     * @minItems 1
     */
    readonly dwells: readonly IDwell[];
  }

  /** A target and how long the gaze rests on it. */
  export interface IDwell {
    /** What is looked at. */
    readonly target: IAutoMovieMotionTarget | IAside;

    /**
     * Mean seconds of an exponentially distributed dwell.
     *
     * @exclusiveMinimum 0
     */
    readonly mean: number;
  }

  /** A look aside from the target before it, turned by the eyes alone. */
  export interface IAside {
    /** The aside. */
    readonly kind: "aside";

    /**
     * Non-negative relative weights of looks in each direction, from the
     * person's own view, with a strictly positive total. `diagonal` is down
     * to either side.
     */
    readonly directions: Readonly<
      Partial<Record<"left" | "right" | "up" | "down" | "diagonal", number>>
    >;
  }
}
