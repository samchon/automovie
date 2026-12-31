import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { layApproach } from "../internal/approach-laying/layApproach";

/** Lay the way of each coordinate through solved poses. */
export namespace AutoMovieKinematicsApproachLaying {
  /** What is asked. */
  export interface IProps {
    /** The state that is there at the begin, with its rates. */
    readonly from: IAutoMovieResolvedPose;

    /**
     * Curves that still run below the new movement, or `null`. It is added to them, so
     * value, speed and acceleration go on without a jump where a target was shifted
     * while the body was on its way. `from` is then the state on them at `start`.
     */
    readonly over: readonly IAutoMovieResolvedPieces[] | null;

    /** The second of the begin. */
    readonly start: number;

    /**
     * What is met one after the other without a hold between, in rising order of the
     * seconds. Coordinates that a relation keeps begin a new list behind it.
     *
     * @minItems 1
     */
    readonly targets: readonly ITarget[];

    /** The roots and coordinates that move. All others keep their value. */
    readonly unknowns: readonly IUnknown[];

    /** By how much the place and the attitude of a root may pass a turning point without being named. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** What moves of one body. */
  export interface IUnknown extends IAutoMovieResolvedPart.IUnknown {
    /**
     * The root moves relative to its bearer when present, in the world otherwise.
     * A forward movement in the world can reverse in the moving frame.
     */
    readonly in?: "bearer";

    /**
     * By how much each of `coordinates` may pass a turning point without being named,
     * in their order and each in its own unit.
     */
    readonly tolerances: Float64Array;

    /**
     * How fast each of `coordinates` may go, in their order and each in its own unit in a second,
     * infinite where nothing bounds it. Absent, nothing bounds any of them.
     */
    readonly speeds?: Float64Array;

    /** The greatest rate of these speeds, in the same way. */
    readonly accelerations?: Float64Array;

    /** The least value of each of `coordinates`, in the same way. A way that would pass it brakes sooner. */
    readonly leasts?: Float64Array;

    /** The greatest values, in the same way. */
    readonly mosts?: Float64Array;
  }

  /** One pose that is met. */
  export interface ITarget {
    /** Its second. */
    readonly second: number;

    /**
     * The solved pose. Its rates are the speeds with which it is passed. A target
     * that has none leaves its speed to the movements that overlap there.
     */
    readonly pose: IAutoMovieResolvedPose;

    /**
     * Solved poses that are passed on the way to it, in rising order of their seconds,
     * which lie between the target before it and this one. Without any the way is straight
     * in the coordinates. The way is drawn to them by an addition that has neither value
     * nor rate nor acceleration at both targets, so these are met as they are without it.
     */
    readonly through: readonly IThrough[];

    /** The time of its movement. */
    readonly time: ITime;

    /** Coordinates that take a time of their own. */
    readonly own: readonly IOwn[];

    /** Movements of stated size that are added to the ones that are found. */
    readonly beside: readonly IBeside[];
  }

  /** A pose between two targets. Its rates count for nothing. */
  export interface IThrough {
    /** Its second. */
    readonly second: number;

    /** The solved pose. */
    readonly pose: IAutoMovieResolvedPose;
  }

  /** When a movement runs. */
  export interface ITime {
    /** The second at which it begins. It may lie before the earlier target. */
    readonly begin: number;

    /** Share of the whole movement at which it is fastest. */
    readonly peak: number;

    /**
     * Share of the whole movement at which the target is met, or `null` when it
     * follows from the speed.
     */
    readonly share: number | null;

    /**
     * The least share at which the target may be met where the speed decides it, for a
     * movement whose room behind the target is known. The whole speed up to that of this
     * share then comes from one step, and behind the target it runs out by itself. Absent, a target is
     * met with a third of the step behind it, and a second movement gives what is missing of the speed.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly least?: number;

    /**
     * Seconds in which it comes to rest when it still moves at the target, or `null`
     * when it runs out by its own step. Only at the last target, such as a touch that
     * leaves a coordinate little room behind it. Its acceleration then jumps there. One
     * that has less room than others states its own, and the others go on as they were.
     *
     * @exclusiveMinimum 0
     */
    readonly stop: number | null;
  }

  /** The time of one coordinate. */
  export interface IOwn extends ITime {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;
  }

  /** A movement whose size is stated. */
  export interface IBeside {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;

    /** The second at which it begins. */
    readonly begin: number;

    /** The second at which it is over. */
    readonly end: number;

    /** Share of its time at which it is fastest. */
    readonly peak: number;

    /** Change of the coordinate, degrees or metres. */
    readonly change: number;
  }

  /** The ways. */
  export interface ILaid {
    /** The curves of the unknowns. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /**
     * Every root and coordinate that goes past a target or its begin, in rising order:
     * of each body the place, the attitude and then the coordinates.
     */
    readonly beyond: readonly IBeyond[];
  }

  /** A root or a coordinate that goes further than it was asked. */
  export interface IBeyond {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate, or which part of the root. */
    readonly coordinate: number | "place" | "attitude";

    /** Number of the target in `targets`, or -1 for the begin. */
    readonly target: number;

    /** The second at which it is furthest. */
    readonly second: number;

    /** How far past it, in the unit of the coordinate, metres for a place and degrees for an attitude. */
    readonly amount: number;
  }

  /**
   * Write one rise and one fall of the speed for each coordinate and target.
   *
   * Every coordinate has the value of each target at its second. The movements to
   * the targets are added, and their sizes are found together, because one that
   * begins early still acts on the target before it. For each coordinate that is a
   * small system with a narrow band. A movement of stated size is added first, and
   * the found ones make up for it, so each target is met with it. Between two targets
   * a coordinate without such a movement does not go back on its way. One that turns at
   * a target comes to rest there and does not pass it, although its next movement has
   * already begun. Where a stated speed or the state at the begin lead it further, the
   * answer says by how much. A movement that is not over at the last target goes on in
   * the curve, so a caller that lets it run out has it already. A root turns by the
   * shortest way, and evenly also where that is up to half a turn.
   *
   * The speed of a coordinate rises and falls without a jump of its acceleration. Where this
   * passes a limit that the way of the least acceleration keeps in the same time, it goes by
   * that one: the speed rises evenly, stays at its greatest where it has to, and falls evenly.
   *
   * It solves no pose and looks at no relation, so what the way passes through is for
   * others to find. Every speed at a target is met, also one against its way. A changed
   * target, second or share costs no pose.
   *
   * What cannot be laid as it is asked is laid as near to it as it can be, and a finding
   * names the difference. A speed along the way of three times the mean one and more is
   * lowered to just below that, with the longest time that would admit it. A coordinate whose
   * acceleration and range are known goes back for it as far as these allow. A target whose
   * second does not follow the one before is left out. A time is brought to the nearest one
   * that a movement can have. Movements that overlap too far to decide their sizes follow
   * one another. A body without any pose gets no pieces.
   *
   * @param work Optional observer of this laying alone, charged before each lookup, attempt and sum. It is not
   *   kept and changes no answer. One that throws leaves no answer.
   */
  export function lay(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<ILaid, ILaid> {
    return layApproach(props, work);
  }
}
