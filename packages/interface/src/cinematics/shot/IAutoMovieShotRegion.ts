import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMoviePerformanceDisplaySite, IAutoMoviePerformancePart, IAutoMoviePerformanceSite } from "../../motion";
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
  readonly frames?: readonly IAutoMovieShotRegion.IFrame[];
  /** Null skips the outer containment verdict. */
  readonly hard: IAutoMovieShotZone | null;
  /** Null skips the inner verdict. Neither zone changes placement. */
  readonly dead: IAutoMovieShotZone | null;
}

export namespace IAutoMovieShotRegion {
  /** Only a rigid part can name a feature. The region supplies the performer. */
  export type IFrame =
    | Omit<IAutoMoviePerformancePart, "performer"> & IAutoMovieShotTarget.IOffset
    | Omit<IAutoMoviePerformanceSite, "performer"> & IAutoMovieShotTarget.IOffset
    | Omit<IAutoMoviePerformanceDisplaySite, "performer"> & IAutoMovieShotTarget.IOffset;
}
