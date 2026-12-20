import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";
import type { IAutoMovieShotZone } from "./IAutoMovieShotZone";

/** Performer points framed together. At least one joint or frame is required. */
export interface IAutoMovieShotRegion extends IAutoMovieCompilerNode {
  readonly performer: string;

  /**
   * Joint ids in this performer's model or shared Human skeleton.
   *
   * @uniqueItems
   */
  readonly joints?: readonly string[];
  /** Material sites and part origins for rigid or articulated subjects. */
  readonly frames?: readonly Omit<IAutoMovieShotTarget.IFrame, "performer">[];
  /** Null skips the outer containment verdict. */
  readonly hard: IAutoMovieShotZone | null;
  /** Null skips the inner verdict. Neither zone changes placement. */
  readonly dead: IAutoMovieShotZone | null;
}
