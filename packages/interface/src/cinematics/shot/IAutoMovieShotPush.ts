import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotAnchor } from "./IAutoMovieShotAnchor";
import type { IAutoMovieShotJoint } from "./IAutoMovieShotJoint";

/** Sweep toward the desired camera. Godot 7c97c297793c spring_arm_3d.cpp:185–205. */
export interface IAutoMovieShotPush {
  readonly type: "push";
  readonly location: IAutoMovieCompilerLocation;
  /**
   * Sphere radius in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
  /** Ignore only a joint's carrier during travel. Check all bodies at rest. */
  readonly safe: IAutoMovieShotAnchor | IAutoMovieShotJoint;
}
