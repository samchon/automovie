import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/**
 * How well a body does what some statements ask, and with which chance.
 *
 * It is a parameter of any statements and names no act. It adds no wish. A
 * demand and a relation still hold, and the report compares what is reached with
 * the statements as they were declared.
 */
export interface IAutoMovieStagingManner extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "manner";

  /** The body. */
  readonly body: string;

  /** When it counts. */
  readonly during: IAutoMovieStagingInterval;

  /**
   * Ids of the statements, cycles or groups that it bears on. Absent, all that
   * the body takes part in.
   */
  readonly of?: readonly string[];

  /**
   * From 0 to 1. At 1 the body takes the easiest and most direct form that its
   * rig allows. Less departs from it in a systematic way: joints held stiffer,
   * a longer way, parts that start in a poorer order, corrections near the end.
   * Absent, 1.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly skill?: number;

  /** By how much ends and contacts lie beside what is stated. Absent, nothing. */
  readonly shift?: IAutoMovieStagingManner.IShift;

  /**
   * Seed of what differs from one occurrence to the next. The draw depends on
   * the seed, the id of the statement and its passes. Absent, nothing is drawn.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly seed?: number;
}
export namespace IAutoMovieStagingManner {
  /** A shift that is the same at every occurrence. */
  export interface IShift {
    /** Seconds later, negative for earlier. Absent, 0. */
    readonly time?: number;

    /** Metres in the axes of the frame in which the place is stated. Absent, 0. */
    readonly place?: IAutoMovieVector3;
  }
}
