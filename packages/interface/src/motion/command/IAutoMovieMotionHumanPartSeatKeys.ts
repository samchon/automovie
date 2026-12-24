import type { IAutoMovieMotionHumanSeatOffset } from "./IAutoMovieMotionHumanSeatOffset";

/**
 * Take a carried body through postures over its seat on film cues: the two-point
 * seat over a jump, a look back over the shoulder.
 *
 * The body moves between consecutive keys from rest to rest and follows its
 * carrier throughout. It rests on its seat before the first key and after the
 * last, with its feet on their rests and its hands on their grips.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSeatKeys {
  /** Operation requested by a reached input. */
  readonly type: "seatKeys";

  /** The postures passed through. */
  readonly props: {
    /**
     * The postures in time order.
     *
     * @minItems 1
     */
    readonly keys: readonly IAutoMovieMotionHumanPartSeatKeys.IKey[];
  };
}

/** The keys of {@link IAutoMovieMotionHumanPartSeatKeys}. */
export namespace IAutoMovieMotionHumanPartSeatKeys {
  /** A posture at one instant. */
  export interface IKey {
    /** The instant. */
    readonly time: ICue | IBetween | IAround;

    /** The change of posture; none when absent. */
    readonly offset?: IAutoMovieMotionHumanSeatOffset;
  }

  /** The one instant a cue track has during the action. */
  export interface ICue {
    /** Discriminator. */
    readonly type: "cue";

    /** The cue track. */
    readonly cue: string;

    /** Seconds after that instant, or before it when negative; none when absent. */
    readonly after?: number;
  }

  /** A share of the way between two cues. */
  export interface IBetween {
    /** Discriminator. */
    readonly type: "between";

    /** The earlier cue track. */
    readonly from: string;

    /** The later cue track. */
    readonly to: string;

    /**
     * The share of the span.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;
  }

  /** An edge of a window centred on the one instant a cue track has. */
  export interface IAround {
    /** Discriminator. */
    readonly type: "around";

    /** The cue track. */
    readonly cue: string;

    /**
     * The window's length, seconds, half of it on each side of the instant.
     *
     * @minimum 0
     */
    readonly span: number;

    /** The edge the key sits on. */
    readonly edge: "start" | "end";
  }
}
