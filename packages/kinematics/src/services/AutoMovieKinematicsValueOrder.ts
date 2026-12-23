import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Order the values that one moment keeps for another. */
export namespace AutoMovieKinematicsValueOrder {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;
  }

  /** One moment at which something is read for later use. */
  export interface IStep {
    /** Number of the moment. */
    readonly moment: number;

    /** Numbers of the statements that count while it is computed. */
    readonly statements: Int32Array;

    /** Where the values go. */
    readonly for: readonly IUse[];
  }

  /** One value of one statement. */
  export interface IUse {
    /** Number of the statement. */
    readonly statement: number;

    /** Number of the value among those that the statement reads. */
    readonly value: number;
  }

  /**
   * Tell which moments have to be known before others can be solved.
   *
   * A frame that stays where it was, or a direction that keeps the value it had,
   * needs the pose of its moment first. A step stands behind every step whose
   * values it needs, and among free ones the earlier moment comes first.
   *
   * Values that need each other in a ring have no answer. They are refused as
   * `conflict` with every statement of the ring. This is the only ring that is a
   * failure: bodies that wait for each other at one moment are solved together.
   *
   * It needs no pose. The cost grows with the kept values.
   */
  export function order(props: IProps): IAutoMovieStagingResult<readonly IStep[]> {
    // @todo Build the graph of kept values and their moments, refuse its rings
    // with their members and order the rest. A place that is taken over from
    // another moment then stands before the solve that reads it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsValueOrder.order", props);
  }
}
