import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieStagingWindow } from "../term/IAutoMovieStagingWindow";
import type { IAutoMovieStagingAim } from "./IAutoMovieStagingAim";

/**
 * A wish that gives way to stronger ones.
 *
 * What is missing is part of the report, at the moment where it is greatest. A
 * goal that is missed is never reported as met.
 */
export interface IAutoMovieStagingGoal
  extends IAutoMovieCompilerNode, IAutoMovieStagingStatement.IWish {
  /** The variant. */
  readonly type: "goal";

  /** When it is wanted. */
  readonly when: IAutoMovieStagingWindow;

  /** What is wanted. */
  readonly aim: IAutoMovieStagingAim;

  /**
   * Coordinates that may move for it. Absent, all that lie between the frames
   * and what bears them.
   */
  readonly by?: readonly IAutoMovieCoordinateReference[];

  /**
   * Whether the wish is a demand. A demand that is missed makes the compilation
   * fail with its finding. Absent or false, the miss is only reported.
   */
  readonly required?: boolean;
}
