import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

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
   * A frame that has no place, such as a line that meets no surface, is refused
   * with its name. It changes nothing and keeps nothing. The cost is one pass
   * over the links above the frames, and one step for each unknown.
   */
  export function measure(props: IProps): IAutoMovieStagingResult<IMeasured> {
    // @todo Place the frames of the statement, compare them direction by
    // direction and give the change with each unknown. Every part that asks
    // whether something holds needs one and the same answer.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsStatementMeasuring.measure", props);
  }
}
