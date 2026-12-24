import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { followRolling } from "../internal/surface-rolling/followRolling";
import { readRolling } from "../internal/surface-rolling/readRolling";
import { rollBody } from "../internal/surface-rolling/rollBody";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

/** Roll round surfaces over the flat ones that they touch. */
export namespace AutoMovieKinematicsSurfaceRolling {
  /** A relation, and what of the rigs is stated already. */
  export interface IAsked {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Number of a statement. */
    readonly statement: number;

    /** Coordinates whose movement something else states while the relation holds. */
    readonly stated: readonly IStated[];
  }

  /** A coordinate of a body. */
  export interface IStated {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate in its rig. */
    readonly coordinate: number;
  }

  /** What a relation may turn. */
  export interface IRolling {
    /** Number of the body of the round side, -1 for the world. */
    readonly body: number;

    /** Number of the body of the flat side, -1 for the world. */
    readonly flat: number;

    /**
     * Coordinates of the round side's rig that nothing states and that can move with its
     * rolling, rising: the one that turns it, the one that steers it, and all that a coupling
     * ties to them.
     */
    readonly coordinates: Int32Array;

    /** Whether the turn of the round side about its axle is stated, so that it leads its way. */
    readonly driven: boolean;

    /**
     * Whether one of these coordinates has the touch under its axis. The round side then goes
     * wherever its axis goes, and tells its body no heading.
     */
    readonly steers: boolean;

    /** Whether the relation lets the round side turn about the normal. */
    readonly heads: boolean;

    /** Whether the round side can roll only with its whole body, as a ball without joints does. */
    readonly tumbles: boolean;
  }

  /** One body whose movement follows from what rolls on it. */
  export interface ILed {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The movement of all bodies, that of this one without its rolling. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Number of the body. */
    readonly body: number;

    /** The relations that move it, at least one. */
    readonly leads: readonly ILead[];

    /** Where a later statement takes something over that rolling has moved. */
    readonly taken: readonly ITaken[];
  }

  /** A relation, and what of the body follows from it for a time. */
  export interface ILead {
    /** Its number. */
    readonly statement: number;

    /** Seconds within the relation. */
    readonly interval: IAutoMovieMotionInterval;

    /** Coordinates of the body that nothing states, as they were read. */
    readonly coordinates: Int32Array;

    /** Whether the root goes where the rolling leads it. */
    readonly shifts: boolean;

    /** Whether the root turns as the rolling asks: about the normal, and with a round side that has no joint of its own. */
    readonly turns: boolean;

    /** The point of the root that something else holds or leads, metres in its axes, or `null` for its origin. */
    readonly pivot: IAutoMovieVector3 | null;
  }

  /** The begin of a statement that states a part of a body. */
  export interface ITaken {
    /** Number of the coordinate, or -1 for the root. */
    readonly coordinate: number;

    /** Its second. */
    readonly second: number;

    /**
     * States that the statement goes on from the value that is there, as a rate does. All that
     * rolling has brought until then stays, so nothing jumps. Absent, the statement states a
     * value, and only whole turns stay. For the root it counts for nothing.
     */
    readonly goesOn?: true;
  }

  /** What rolling adds to a body. */
  export interface IRolled {
    /** Differences from the movement, each with either a root or coordinates. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];
  }

  /** What is asked of one relation. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The second of each moment. */
    readonly seconds: Float64Array;

    /** The movement of both sides and of what holds them, since they began to touch. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Number of a relation with `meet: "surfaces"`, one side of which is round. */
    readonly statement: number;

    /** Seconds within the relation at which the round side is asked, in any order. */
    readonly at: Float64Array;

    /** From which side a change at one of them is read. The begin and the end of the relation are read from within. */
    readonly side: AutoMovieCompilerSide;
  }

  /**
   * Tell which coordinates a relation may turn.
   *
   * It reads the rig and the relation, and no movement. `null` says that nothing in the
   * statement rolls: both sides are flat, or it leaves both directions of the plane open.
   */
  export function read(
    props: IAsked,
  ): IAutoMovieStagingResult<IRolling | null> {
    return readRolling(props);
  }

  /**
   * Move one body so that what rolls on it slips as little as it can.
   *
   * At each second all its touches are taken together, and everything that nothing states
   * moves so that the squares of their slips are least. A wheel that is led turns by its way
   * with whole turns, one that is turned leads its axle, a wheel that a gear ties to others
   * turns them along, a ball turns about the axis square to its way, a trailer takes the
   * heading of its wheels, and an axle that can steer heads along its way. On a curved way the
   * movement that is right depends on the whole way before it, so it is added up over time.
   *
   * It names no kind of body: they differ in their surfaces and joints alone. What two touches
   * exclude is left as slip. Behind its last touch a turn goes on with the rate that it had
   * until a statement takes it over. The cost is some sweeps of the body for each knot of its
   * curves, and more where its way bends.
   */
  export function roll(props: ILed): IAutoMovieStagingResult<IRolled, IRolled> {
    return rollBody(props);
  }

  /**
   * Follow the movement from the begin of a relation, and give the round side with its slip at
   * some seconds, in their order.
   *
   * What counts is the way of its own point where it touches, seen from the flat side: the sum
   * of it over the time is the slip. A place is `null` where the movement is not known. A
   * second outside the relation is read at the nearest one within it, and told. There is no
   * value where no side rolls: both are flat, or both are round, whose touch is not calculated
   * yet.
   */
  export function follow(
    props: IProps,
  ): IAutoMovieStagingResult<
    readonly (AutoMovieKinematicsStatementMeasuring.IRolled | null)[],
    readonly (AutoMovieKinematicsStatementMeasuring.IRolled | null)[] | null
  > {
    return followRolling(props);
  }
}
