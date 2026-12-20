import type { IAutoMovieCompilerLocation } from "../../compiler";

/** A camera target independent of visible regions. Blender constraint.cc:1310–1348. */
export interface IAutoMovieShotJoint {
  readonly type: "joint";
  readonly location: IAutoMovieCompilerLocation;
  readonly performer: string;
  /** Model joint id or shared Human joint name. */
  readonly joint: string;
}
