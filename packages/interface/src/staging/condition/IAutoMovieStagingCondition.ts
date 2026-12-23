import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingWindow } from "../term/IAutoMovieStagingWindow";
import type { IAutoMovieStagingPredicate } from "./IAutoMovieStagingPredicate";

/**
 * A question that moves nothing.
 *
 * The report answers for every part of the window whether it holds, is broken
 * or could not be decided.
 */
export interface IAutoMovieStagingCondition extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "condition";

  /** When it is asked. */
  readonly when: IAutoMovieStagingWindow;

  /** What is asked. */
  readonly that: IAutoMovieStagingPredicate;

  /**
   * Whether a broken condition makes the compilation fail. Absent or false, it
   * is only reported.
   */
  readonly required?: boolean;
}
