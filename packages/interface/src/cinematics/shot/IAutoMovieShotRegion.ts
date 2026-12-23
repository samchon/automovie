import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieShotRegionDisplaySite } from "./IAutoMovieShotRegionDisplaySite";
import type { IAutoMovieShotRegionPart } from "./IAutoMovieShotRegionPart";
import type { IAutoMovieShotRegionSite } from "./IAutoMovieShotRegionSite";
import type { IAutoMovieShotZone } from "./IAutoMovieShotZone";

/**
 * Performer points framed together. At least one joint or frame is required.
 *
 * @todo Waits for the engine's one declaration of a model by a registered
 *   generator, and its contacts that begin. Then those replace the human fields
 *   here.
 */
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
    | IAutoMovieShotRegionDisplaySite
    | IAutoMovieShotRegionPart
    | IAutoMovieShotRegionSite;
}
