import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieShotRegionDisplaySite } from "./IAutoMovieShotRegionDisplaySite";
import type { IAutoMovieShotRegionPart } from "./IAutoMovieShotRegionPart";
import type { IAutoMovieShotRegionSite } from "./IAutoMovieShotRegionSite";
import type { IAutoMovieShotZone } from "./IAutoMovieShotZone";

/** Points of one body framed together. At least one joint or frame is required. */
export interface IAutoMovieShotRegion extends IAutoMovieCompilerNode {
  /** Id of the body in the scene. */
  readonly performer: string;

  /**
   * Ids of joints in the body's rig.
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
    | IAutoMovieShotRegionDisplaySite
    | IAutoMovieShotRegionPart
    | IAutoMovieShotRegionSite;
}
