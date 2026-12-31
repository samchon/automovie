import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagedBody } from "./IAutoMovieStagedBody";
import type { IAutoMovieStagedCurve } from "./IAutoMovieStagedCurve";
import type { IAutoMovieStagedEvent } from "./IAutoMovieStagedEvent";
import type { IAutoMovieStagedGroup } from "./IAutoMovieStagedGroup";
import type { IAutoMovieStagedInstant } from "./IAutoMovieStagedInstant";
import type { IAutoMovieStagedLayer } from "./IAutoMovieStagedLayer";
import type { IAutoMovieStagedOrder } from "./IAutoMovieStagedOrder";
import type { IAutoMovieStagedRelation } from "./IAutoMovieStagedRelation";
import type { IAutoMovieStagedSurface } from "./IAutoMovieStagedSurface";

/**
 * The played form of a staging: curves, stored states and events.
 *
 * It is plain data that needs neither the staging nor a solver. Its state at a
 * second follows from that second alone, so frames can be read in any order.
 * Every index points to an earlier member, so one pass from front to back
 * places everything.
 *
 * Seconds are those of the staging's clock. Numbers are metres, degrees and
 * the units of channels.
 *
 * This form is open to change until the plans that are built on it have been
 * compared. A reader states what it needs and does not build on a detail.
 */
export interface IAutoMovieStagedMotion {
  /** The tag. */
  readonly type: "staged-motion";

  /** Id of the staging. */
  readonly staging: string;

  /** Digest of everything that decided this motion. */
  readonly digest: string;

  /** The seconds it covers. The last one is included as a left limit. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Roots and coordinates outside a consumer's demand, by body and time.
   * Their stored values may omit corrections and cannot supply a continuation.
   * Absent, no part was left unread. This describes coverage of the curves
   * independently of the movement digest.
   */
  readonly unread?: readonly IAutoMovieStagedMotion.IUnread[];

  /**
   * Acceleration of free fall in world axes, metres per second squared, as the staging
   * states it. Absent, the motion does not tell.
   */
  readonly gravity?: IAutoMovieVector3;

  /** All curves, addressed by their number. */
  readonly curves: readonly IAutoMovieStagedCurve[];

  /** The bodies in the order of the staging. */
  readonly bodies: readonly IAutoMovieStagedBody[];

  /**
   * In which order bodies are placed, by interval. A body stands behind the
   * bodies that hold it.
   */
  readonly orders: readonly IAutoMovieStagedOrder[];

  /** Every relation with its time and its load. */
  readonly relations: readonly IAutoMovieStagedRelation[];

  /** What happened at single moments, in order of time. */
  readonly events: readonly IAutoMovieStagedEvent[];

  /** The seconds that were found for the declared instants. */
  readonly instants: readonly IAutoMovieStagedInstant[];

  /**
   * When each group, cycle and choice lasted, one for each pass around it. One in which
   * nothing happened is not listed. Absent, the motion does not tell.
   */
  readonly groups?: readonly IAutoMovieStagedGroup[];

  /** The waves of the declared fluids that a part shows. Absent, there are none. */
  readonly surfaces?: readonly IAutoMovieStagedSurface[];

  /** The matter that lies over links. Absent, there is none. */
  readonly layers?: readonly IAutoMovieStagedLayer[];

  /**
   * For each body, its index in the preceding motion when it took over that body's
   * state, or -1 when it began anew. Absent when no body took over a state.
   * This correspondence is independent of the digest of the movement.
   */
  readonly carried?: readonly number[];

  /**
   * Earlier movements needed to draw lasting surface changes. Available on a
   * continued playback with a handoff. The archive keeps only the correspondence.
   * The picture depends on this chain, while the movement digest excludes it.
   */
  readonly history?: IAutoMovieStagedMotion.IHistory;

  /**
   * Timed discrete environment axis states in rising second order when the staging
   * sets or continues environment axes. Absent when no environment axes change.
   */
  readonly environmentStates?: readonly IAutoMovieStagedMotion.IEnvironmentState[];

  /**
   * Accepted claims on placements of named ground bodies, in declaration order.
   * An empty list means every claim failed. Absent when the compiler did not
   * bind claims here, including a part scene that already placed its bodies.
   */
  readonly replacements?: readonly IAutoMovieStagedMotion.IReplacement[];
}
export namespace IAutoMovieStagedMotion {
  /** One occurrence shared by the moving body, picture, light and obstacle. */
  export interface IReplacement {
    /** Id of the body taking over. */
    readonly body: string;

    /** Id of the body whose environment supplied this placement. */
    readonly ground: string;

    /** Literal path in the compiled environment, including repeat segments. */
    readonly path: readonly [string, ...string[]];

    /** Repeat selections in path order. */
    readonly iterations: readonly number[];
  }

  /** What a partial play left out of one body between two cuts. */
  export interface IUnread {
    /** Number of the body in the motion. */
    readonly body: number;

    /** From the right side of the start to the left side of the end. */
    readonly interval: IAutoMovieMotionInterval;

    /** Whether the root was left unread. */
    readonly root: boolean;

    /** Unread coordinate numbers in this body's rig, rising. */
    readonly coordinates: Int32Array;
  }

  /** One cut in a finite chain of movements, from the current one toward the first. */
  export interface IHistory {
    /** The preceding movement, with its own earlier cuts if any. */
    readonly motion: IAutoMovieStagedMotion;

    /** Seconds on its clock, clamped to its interval and read from the left. */
    readonly second: number;

    /** The current movement's `carried` correspondence into this preceding movement. */
    readonly bodies: readonly number[];
  }

  /** Discrete environment axis state snapshot active from {@link from} onward. */
  export interface IEnvironmentState {
    /** Second on the staging clock from which this state holds (inclusive on the right). */
    readonly from: number;

    /**
     * Active axis choices keyed by canonical occurrence path (`JSON.stringify(occurrence)`)
     * to `{ [axis]: state }`.
     */
    readonly choices: Readonly<Record<string, Readonly<Record<string, string>>>>;
  }
}
