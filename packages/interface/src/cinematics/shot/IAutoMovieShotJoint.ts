import type { IAutoMovieCompilerLocation } from "../../compiler";

/**
 * A camera target independent of visible regions. Blender constraint.cc:1310–1348.
 *
 * @todo Waits for the engine's one declaration of a model by a registered
 *   generator, and its contacts that begin. Then those replace the human fields
 *   here.
 */
export interface IAutoMovieShotJoint {
  readonly type: "joint";
  readonly location: IAutoMovieCompilerLocation;
  readonly performer: string;
  /** Model joint id or shared Human joint name. */
  readonly joint: string;
}
