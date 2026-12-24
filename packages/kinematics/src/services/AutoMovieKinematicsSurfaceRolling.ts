import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { followRolling } from "../internal/surface-rolling/followRolling";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

/** Follow a round surface over the flat one on which it rolls. */
export namespace AutoMovieKinematicsSurfaceRolling {
  /** What is asked. */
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

    /**
     * Whether the round side turns by what its way asks. If so, its turn in the movement is
     * a begin that is mended, as for a wheel whose axle is led. If not, the movement stays as
     * it is and slips, as for a wheel whose turn is given and that drives its axle.
     */
    readonly turns: boolean;
  }

  /** What was found. */
  export interface IFollowed {
    /** One place for each asked second, in their order, or `null` where the movement is not known. */
    readonly places: readonly (IPlace | null)[];

    /** Number of the body of the round side. */
    readonly body: number;

    /**
     * What turns the round side about the axis about which its site rolls. `null` when no
     * single coordinate does, and when its site states no such axis.
     */
    readonly spin: ISpin | null;
  }

  /** The round side at one second. */
  export interface IPlace {
    /**
     * Where it is with the slip that is left, as the reading of a pose takes it. From there
     * a pose near it counts its own slip.
     */
    readonly rolled: AutoMovieKinematicsStatementMeasuring.IRolled;

    /**
     * Turn about the axis of its site that was added to the movement, degrees, with whole
     * turns. 0 when it does not turn, and when its site states no axis.
     */
    readonly turn: number;

    /** Change of that turn, degrees per second. */
    readonly turnRate: number;
  }

  /** A coordinate that turns a site about its own axis of rolling. */
  export interface ISpin {
    /** Number of the coordinate in the rig. */
    readonly coordinate: number;

    /** 1 when both turn the same way, -1 when they turn against each other. */
    readonly sign: 1 | -1;
  }

  /**
   * Follow the movement from the begin of the relation, and give the round side at some
   * seconds.
   *
   * What counts is the way of its own point where it touches, seen from the flat side: the
   * sum of it over the time is the slip. A turn about the axis of its site takes the part
   * of it along the way of rolling, and what lies across is left. A round site without an
   * axis turns about any axis that lies along the plane, and takes all. On a curved way the
   * turn that is right at a second depends on the whole way before it, so it is added up
   * and not read from the place.
   *
   * It names no wheel: a ball, a roller, a barrel and a box that tumbles over its edges
   * differ in their surfaces alone. It changes nothing. A second outside the relation is read
   * at the nearest one within it, and told. The value is `null` where no side rolls: both are
   * flat, or both are round, whose touch is not calculated yet. The cost is some readings of
   * two chains for each knot of their curves, and more where the way bends.
   */
  export function follow(props: IProps): IAutoMovieStagingResult<IFollowed, IFollowed | null> {
    return followRolling(props);
  }
}
