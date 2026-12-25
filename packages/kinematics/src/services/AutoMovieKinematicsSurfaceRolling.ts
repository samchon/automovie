import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { followRolling } from "../internal/surface-rolling/followRolling";
import { placeRolling } from "../internal/surface-rolling/placeRolling";
import { prepareTouching } from "../internal/surface-rolling/prepareTouching";
import { readRolling } from "../internal/surface-rolling/readRolling";
import { rollBody } from "../internal/surface-rolling/rollBody";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

/** Roll round surfaces over the ones that they touch, flat or round. */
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

    /** Number of the body of the other side, over which it rolls, -1 for the world. */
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

  /** A round side at one second. */
  export interface IPlace {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The movement of both sides and of what holds them. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Number of a relation with `meet: "surfaces"`, one side of which is round. */
    readonly statement: number;

    /** The second. */
    readonly second: number;

    /** From which side a change at that second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /** Two sides of a played motion that touch. */
  export interface ITouch {
    /** The bodies of the motion. */
    readonly bodies: readonly Pick<IAutoMovieStagedBody, "rig">[];

    /** The first frame of the relation. */
    readonly a: IAutoMovieResolvedFrame;

    /** Its second frame. */
    readonly b: IAutoMovieResolvedFrame;

    /** Speed below which nothing is heard to move, metres per second. */
    readonly still: number;
  }

  /** How two sides that touch pass each other. */
  export interface ITouching {
    /**
     * `holds` where nothing moves at the touch, `rolls` where the place of touch travels over
     * both sides without a slip, and `slides` where one passes the other.
     */
    readonly state: "holds" | "rolls" | "slides";

    /** The place of touch in the world, metres. */
    readonly point: IAutoMovieVector3;

    /** How fast the sides pass each other there, metres per second. */
    readonly slip: number;

    /** How fast the place of touch travels over each side, metres per second. */
    readonly along: readonly [a: number, b: number];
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
   * Move one body with what rolls on it.
   *
   * Each round side turns by its way over its radius, with whole turns. One whose turn is
   * stated leads its axle, a wheel that a gear ties to others turns them along, and a ball
   * turns about the axis square to its way. A trailer is drawn by its hitch and a caster by its
   * axis, both by the way over the length that trails, and an axle over its touch heads along
   * its way. Nothing is searched, and no system of equations is solved.
   *
   * It names no kind of body: they differ in their surfaces and joints alone. Where one turn
   * serves several touches each counts by its lever, and what they exclude is left as slip.
   * Behind its last touch a turn goes on with the rate that it had until a statement takes it
   * over. The cost is two sweeps of the body for each thirtieth of a second.
   */
  export function roll(props: ILed): IAutoMovieStagingResult<IRolled, IRolled> {
    return rollBody(props);
  }

  /**
   * Place the round side of a relation from its other side at one second, or give `null` where
   * the movement is not known or nothing in the relation rolls. Its slip is not added up.
   */
  export function place(props: IPlace): IAutoMovieRigidTransform | null {
    return placeRolling(props);
  }

  /**
   * Prepare to tell whether two sides that touch hold, roll or slide at a second of a played
   * motion, and how fast, as a sound needs it.
   *
   * Their surfaces are prepared here. What is given back takes the state of all bodies at a second,
   * read with rates. It costs one or two readings of the touch and is asked only where something is
   * to be heard. The force between both is that of the relation in the motion. There is no value where
   * a body does not exist, the sample has no rates, or no link and no loose part carries a side.
   */
  export function prepareTouch(
    props: ITouch,
  ): (sample: IAutoMovieStagedSample) => IAutoMovieStagingResult<ITouching, null> {
    return prepareTouching(props);
  }

  /**
   * Follow the movement from the begin of a relation, and give the round side with its slip at
   * some seconds, in their order.
   *
   * What counts is the way of its own point where it touches, seen from the other side: the sum
   * of it over the time is the slip. A place is `null` where the movement is not known. A
   * second outside the relation is read at the nearest one within it, and told. There is no
   * value where no side rolls, as between two flat ones.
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
