import type { IAutoMovieCompilerLocation } from "../../compiler";

/** A joint of any body as a camera target, independent of visible regions. */
export interface IAutoMovieShotJoint {
  readonly type: "joint";
  readonly location?: IAutoMovieCompilerLocation;
  /** Id of the body in the scene. */
  readonly performer: string;
  /** Id of the joint in the body's rig. */
  readonly joint: string;
}
