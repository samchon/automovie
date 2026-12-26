import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  AutoMovieStagingUnit,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { answerTie } from "../internal/stated-ties/answerTie";
import { measureStatement } from "../internal/statement-measuring/measureStatement";
import type { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";

/** Tell how far a pose is from what a statement asks. */
export namespace AutoMovieKinematicsStatementMeasuring {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Number of the statement. */
    readonly statement: number;

    /** Every body that the statement reads. */
    readonly pose: IAutoMovieResolvedPose;

    /** The second on the staging's clock, for values that change over time. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;

    /** The second of each moment. */
    readonly seconds: Float64Array;

    /** Poses at other moments that the statement reads. */
    readonly kept: readonly IKept[];

    /** Places of the ways that the statement follows, at this second. */
    readonly ways: readonly IWay[];

    /** Places at which additions want frames, at this second. */
    readonly moved: readonly IMoved[];

    /**
     * Where the round surfaces of relations are at a known slip, at this second. A surface on a
     * ground that is given by a rule counts among them. Without its entry a relation that asks
     * for `x` or `z` of a round surface gives no row for them, and that is told as missing. At
     * the second at which it begins it needs none. Absent, nobody gives one.
     */
    readonly rolled?: readonly IRolled[];

    /**
     * What stated ties remember at this second. A tie that binds for a while, from the place
     * that it finds or one way asks for nothing without its entry, and that is told as missing.
     * Absent, nobody gives one.
     */
    readonly tied?: readonly ITied[];

    /**
     * The solids whose distance counts, or `null` when none does. A clearance then has no
     * row and is told as missing. Only the pairs that name the statement are read.
     */
    readonly solids: ISolids | null;

    /**
     * Frames that belong to another movement than this one, read at this second with their
     * value and rate. A frame with the rule `base` is found here by what it says. One that is
     * missing leaves what reads it untested. Absent, no such frame is known.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];

    /**
     * The bodies where only their bases place them, or `null` when no frame asks for
     * it.
     */
    readonly bases: IAutoMovieResolvedPose | null;

    /**
     * Roots and coordinates whose effect is asked. An empty list asks for the
     * error alone.
     */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
  }

  /** The pose at another moment. */
  export interface IKept {
    /** Number of the moment. */
    readonly moment: number;

    /** The bodies there. */
    readonly pose: IAutoMovieResolvedPose;
  }

  /** Where a way that was laid and timed is at this second. */
  export interface IWay {
    /** Number of the path. */
    readonly statement: number;

    /** Place and attitude of its frame in the frame in which it is stated. */
    readonly at: IAutoMovieRigidTransform;

    /** Its velocity there. */
    readonly velocity: Required<IAutoMovieStagingVelocity>;
  }

  /** Where a frame has to be so that it has what additions give it. */
  export interface IMoved {
    /**
     * Number of the addition. Additions that move one frame at one second share one
     * entry, under the first of them, and the others are answered by it.
     */
    readonly statement: number;

    /** Number of the frame in the list of that addition. */
    readonly target: number;

    /**
     * Place and attitude in the world: those that the frame has in the pose of the same
     * moment without `moved`, with the sum of all additions on it. That pose has all
     * corrections and the additions on coordinates, and no addition on a frame. So an
     * addition of 0 changes nothing.
     */
    readonly at: IAutoMovieRigidTransform;

    /** Its velocity there, or `null` when no rates are asked. */
    readonly velocity: Required<IAutoMovieStagingVelocity> | null;

    /** Whether its place is asked. */
    readonly shift: boolean;

    /** Whether its attitude is asked. */
    readonly turn: boolean;

    /**
     * Whether the one of both that is not asked stays where `at` has it as well. It ranks behind all that
     * is asked, and nothing is told where it has to give way. Absent, it does not count.
     */
    readonly keeps?: boolean;
  }

  /** Where a round surface is after its way over the other one. Of two round ones that is the one that moves, that rolls or else the second. */
  export interface IRolled {
    /** Number of the relation. */
    readonly statement: number;

    /**
     * Place and attitude of the frame of the round side in the frame of the other one, near
     * the pose that is asked. From there the slip is counted on.
     */
    readonly at: IAutoMovieRigidTransform;

    /**
     * How far both surfaces have slipped there since they began to touch, metres along `x`
     * and `z` of the relation.
     */
    readonly slip: readonly [x: number, z: number];

    /**
     * How far they had slipped at the moments from which the relation keeps `x` or `z`, counted
     * as `slip` is. Absent, none is known, and what is kept is told as missing.
     */
    readonly kept?: readonly ISlipped[];
  }

  /** The slip of a relation at a moment. */
  export interface ISlipped {
    /** Number of the moment. */
    readonly moment: number;

    /** Metres along `x` and `z` of the relation. */
    readonly slip: readonly [x: number, z: number];
  }

  /** What a stated tie remembers of the movement before a second. */
  export interface ITied {
    /** Number of the coupling. */
    readonly statement: number;

    /** Whether it binds, from which value on and where it was caught. */
    readonly state: AutoMovieGeometryRigRoomOperations.ITieState;

    /** Values of its members near this second, in the order of its fields, with whole turns counted. */
    readonly values: Float64Array;
  }

  /** The movement in which a stated tie is followed. */
  export interface ITieProps extends Pick<
    AutoMovieKinematicsBaseChecking.IProps,
    "staging" | "schedule" | "reads" | "pieces" | "tracks"
  > {
    /** Number of the statement. */
    readonly statement: number;

    /** The second. */
    readonly second: number;

    /** The side from which that second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /** Solids of the bodies and the distances that they keep. */
  export interface ISolids {
    /** Every solid of every body that a pair names. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /** Number of the first link of each body, by the body's number, or -1. */
    readonly first: Int32Array;

    /** The pairs. One pair of links gives one row, at its nearest points. */
    readonly pairs: readonly ISolidPair[];

    /**
     * Metres by which a distance is asked to be greater than its gap. A later proof
     * accepts one that is smaller by the same amount, so that a pose which has just
     * reached it is not found again.
     *
     * @minimum 0
     */
    readonly slack: number;
  }

  /** Two links that keep a distance. */
  export interface ISolidPair {
    /** The links and the gap. */
    readonly pair: AutoMoviePhysicsClearanceProof.IPair;

    /** Number of the statement that asks for it, or `null` for the shared margin. */
    readonly statement: number | null;

    /** Its rank. */
    readonly rank: AutoMovieStagingRank;
  }

  /** How far the pose is off. */
  export interface IMeasured {
    /** One row for each direction or value that the statement asks for. */
    readonly rows: readonly IRow[];

    /**
     * Change of each row's value with each freedom, stored by rows. The columns
     * are the unknowns in their order: a root as three shifts in metres and three
     * turns in degrees in world axes, then its coordinates in their units.
     */
    readonly derivative: Float64Array;

    /**
     * Change of each row's value per second while no unknown moves, or `null`
     * when the pose has no rates.
     */
    readonly drift: Float64Array | null;
  }

  /** One compared number. */
  export interface IRow {
    /** The direction or value as the report names it, or `null` for the whole. */
    readonly part: string | null;

    /** Number of the pair in `solids` whose distance it is, or -1. */
    readonly pair: number;

    /** The value that the pose has. */
    readonly value: number;

    /** Its unit. */
    readonly unit: AutoMovieStagingUnit;

    /** Least value that is asked, or negative infinity. */
    readonly least: number;

    /** Greatest value that is asked, or infinity. */
    readonly most: number;

    /** Greatest error that counts as met, in the same unit. */
    readonly tolerance: number;

    /**
     * Change per second of the asked value that is nearest to `value`, on the asked
     * side. With `drift` it tells how fast the pose has to follow.
     */
    readonly rate: number;
  }

  /**
   * Read a statement on a pose.
   *
   * It is the only place that says what a relation, a goal or a measure means on
   * a pose. The search for what does not hold, the solve and the judge all ask
   * it, so they cannot disagree. Turns are components of one rotation vector, and
   * a row about half a turn is continued from its bound and does not jump.
   *
   * The number of an addition asks how far its frames are from `moved`. A pair of
   * solids is read at its two nearest points, and its row changes with their distance
   * along the line between them. Solids whose distance is only bounded give no row.
   *
   * There is always an answer. What cannot be read has no row, such as a direction to a
   * frame that has no place, and an error names it. All other rows count as they are. A
   * direction that rests at a value which nobody has chosen has none either, and is
   * told as a warning. Bounds that have crossed at this second count as the least one.
   *
   * It changes nothing and keeps nothing. The cost is one pass over the links above the
   * frames, and one step for each unknown.
   */
  export function measure(
    props: IProps,
  ): IAutoMovieStagingResult<IMeasured, IMeasured> {
    return measureStatement(props);
  }

  /**
   * Follow a stated tie through a movement, for a pose of one second.
   *
   * A coordinate condition is followed through its cubic crossings and reversals.
   * Directions and one-way catches are also sampled at picture times.
   * What the tie remembers there comes from the time before, so the pose of the second
   * itself is never bound by what it is.
   *
   * It is `null` for a statement that is no tie and for a tie that remembers nothing.
   */
  export function follow(
    props: ITieProps,
  ): IAutoMovieStagingResult<ITied | null> {
    return answerTie(props);
  }
}
