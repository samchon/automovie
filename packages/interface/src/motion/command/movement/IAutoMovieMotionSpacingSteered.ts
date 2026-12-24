import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionCourse } from "./IAutoMovieMotionCourse";

/**
 * Members that steer by their neighbours in three dimensions: away from the
 * near ones, along with the middle ones and toward the far ones.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingSteered {
  /** Steering by neighbours. */
  readonly type: "steered";

  /**
   * The members at the first second.
   *
   * @minItems 1
   */
  readonly agents: readonly IAutoMovieMotionSpacingSteered.IAgent[];

  /** Metres within which a member moves away from the others. */
  readonly repulsion: number;

  /** Metres within which it turns the way they go; `repulsion` when absent. */
  readonly orientation?: number;

  /** Metres within which it moves toward them, at least `orientation`. */
  readonly attraction: number;

  /**
   * The angle it sees over, degrees.
   *
   * @exclusiveMinimum 0
   * @maximum 360
   */
  readonly vision: number;

  /**
   * Metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;

  /**
   * The fastest it turns, degrees per second.
   *
   * @exclusiveMinimum 0
   */
  readonly turn: number;

  /**
   * The spread of its heading's noise, degrees.
   *
   * @minimum 0
   */
  readonly noise: number;

  /** The course whose moving point they head for; none when absent. */
  readonly goal?: IAutoMovieMotionCourse;

  /**
   * The goal's weight against the neighbours; 0.5 when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly lead?: number;

  /** Spheres they avoid; none when absent. */
  readonly obstacles?: readonly IAutoMovieMotionSpacingSteered.IObstacle[];

  /** Lowest world height; unlimited when absent. */
  readonly floor?: number;

  /** Highest world height; unlimited when absent. */
  readonly ceiling?: number;

  /** First film second; the goal course's when absent. */
  readonly start?: number;

  /** Last film second; the goal course's when absent. */
  readonly end?: number;

  /** Seconds between the planned keys; 0.1 when absent. */
  readonly step?: number;

  /** The seed of the noise. */
  readonly seed: string;
}

/** Members and obstacles of {@link IAutoMovieMotionSpacingSteered}. */
export namespace IAutoMovieMotionSpacingSteered {
  /** One member at the first second. */
  export interface IAgent {
    /** World metres. */
    readonly at: IAutoMovieVector3;

    /** Metres per second, nonzero. */
    readonly velocity: IAutoMovieVector3;
  }

  /** A sphere the members avoid. */
  export interface IObstacle {
    /** What its centre follows. */
    readonly centre: IAutoMovieMotionCourse;

    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Metres beyond it at which members flee it; 0 when absent. */
    readonly fear?: number;
  }
}
