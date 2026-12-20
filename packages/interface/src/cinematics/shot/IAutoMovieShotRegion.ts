import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieShotZone } from "./IAutoMovieShotZone";

/** Joints framed together. CamOn CameraOperator.cs:120–122. */
export interface IAutoMovieShotRegion extends IAutoMovieCompilerNode {
  readonly performer: string;

  /**
   * Joint ids in this performer's model or shared Human skeleton.
   *
   * @minItems 1
   * @uniqueItems
   */
  readonly joints: readonly string[];
  /** Null skips the outer containment verdict. */
  readonly hard: IAutoMovieShotZone | null;
  /** Null skips the inner verdict. Neither zone changes placement. */
  readonly dead: IAutoMovieShotZone | null;
}
