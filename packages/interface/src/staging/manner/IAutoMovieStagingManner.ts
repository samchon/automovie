import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/**
 * How a body does what some statements ask, and with which chance.
 *
 * It is a parameter of any statements and names no act. The engine gives the
 * named values no meaning: a statement reads one through a table
 * (`IAutoMovieNumberTable`), and whoever writes the table says what the value
 * does and where that was measured. So skill, age, tiredness or haste are values
 * like any other, and none of them has a fixed form.
 *
 * It adds no wish. A demand and a relation still hold, and the report compares
 * what is reached with the statements as they were declared. This form is open to
 * change until the research on it is finished.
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

  /** The values that statements can read by name. Absent, none. */
  readonly values?: readonly IAutoMovieStagingManner.INamed[];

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
  /** One named value. */
  export interface INamed {
    /** Its name. */
    readonly name: string;

    /** The value. */
    readonly value: number;
  }

  /** A shift that is the same at every occurrence. */
  export interface IShift {
    /** Seconds later, negative for earlier. Absent, 0. */
    readonly time?: number;

    /** Metres in the axes of the frame in which the place is stated. Absent, 0. */
    readonly place?: IAutoMovieVector3;
  }
}
