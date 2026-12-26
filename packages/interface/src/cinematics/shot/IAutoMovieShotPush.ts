import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotAnchor } from "./IAutoMovieShotAnchor";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";

/** Sweep a clearance sphere from the safe point toward the desired camera. */
export interface IAutoMovieShotPush {
  readonly type: "push";
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Sphere radius in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
  /** Exclude only the selected carrier during travel. Recheck every body at rest. */
  readonly safe: IAutoMovieShotAnchor | IAutoMovieShotTarget;
}
