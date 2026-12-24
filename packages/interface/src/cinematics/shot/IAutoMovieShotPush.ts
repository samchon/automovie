import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotAnchor } from "./IAutoMovieShotAnchor";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";

/** Sweep toward the desired camera. Godot 7c97c297793c spring_arm_3d.cpp:185–205. */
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
