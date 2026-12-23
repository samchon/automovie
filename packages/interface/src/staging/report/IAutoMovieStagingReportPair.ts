import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";
import type { IAutoMovieStagingAddress } from "./IAutoMovieStagingAddress";
import type { IAutoMovieStagingAnswer } from "./IAutoMovieStagingAnswer";

/**
 * The distance of two bodies over one interval.
 *
 * A passage or a touch that the author stated is `met` and stands here too, so what
 * was meant can be told from what nobody meant.
 */
export interface IAutoMovieStagingReportPair {
  /** Id of one body. */
  readonly a: string;

  /** Id of the other body. The same id asks for the body against itself. */
  readonly b: string;

  /**
   * The statement that decided what they may do, or `null` where the shared clearance
   * did.
   */
  readonly meeting: IAutoMovieStagingAddress | null;

  /**
   * Least distance that was read, negative by the depth, or `null` for an untested
   * pair.
   */
  readonly least: IAutoMovieQuantity | null;

  /** What was found. An untested pair is never reported as clear. */
  readonly answer: IAutoMovieStagingAnswer;
}
