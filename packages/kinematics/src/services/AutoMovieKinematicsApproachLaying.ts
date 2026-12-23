import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Lay the way of each coordinate through solved poses. */
export namespace AutoMovieKinematicsApproachLaying {
  /** What is asked. */
  export interface IProps {
    /** The state that is there at the begin, with its rates. */
    readonly from: IAutoMovieResolvedPose;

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
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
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
     * The solved pose when half of the way is done, or `null` when the way is
     * straight in the coordinates. The way is drawn to it by an addition that is 0
     * at both targets, so the speed still rises and falls once.
     */
    readonly half: IAutoMovieResolvedPose | null;

    /** The time of its movement. */
    readonly time: ITime;

    /** Coordinates that take a time of their own. */
    readonly own: readonly IOwn[];

    /** Movements of stated size that are added to the ones that are found. */
    readonly beside: readonly IBeside[];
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

  /**
   * Write one rise and one fall of the speed for each coordinate and target.
   *
   * Every coordinate has the value of each target at its second. The movements to
   * the targets are added, and their sizes are found together, because one that
   * begins early still acts on the target before it. For each coordinate that is a
   * small system with a narrow band. A movement of stated size is added first, and
   * the found ones make up for it, so each target is met with it. Between two targets
   * a coordinate without such a movement never goes back on its way, except by the
   * little that an overlap leads it beyond a turning point. A
   * movement that is not over at the last target goes on in the curve, so a caller
   * that lets it run out has it already. A root turns by the shortest way.
   *
   * It solves no pose and looks at no relation, so what the way passes through is for
   * others to find. A time that is too long for the speed at a target is refused with
   * the longest one. A changed target, second or share costs no pose.
   */
  export function lay(props: IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
    // @todo Shape the step of each movement, solve the sizes of the steps so that all
    // targets are met, and add them on the union of their knots. Every movement
    // between targets that nobody has keyed takes this way.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsApproachLaying.lay", props);
  }
}
