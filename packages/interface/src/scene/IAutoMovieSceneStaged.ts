import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type { IAutoMovieStaging } from "../staging";

/**
 * A scene whose movement is a staging.
 *
 * What moves, carries or is met is a body of the staging. A body that names a
 * model or another declaration of the module is drawn with it. One that states
 * its rig in place has no picture.
 */
export interface IAutoMovieSceneStaged extends IAutoMovieCompilerNode {
  readonly type: "scene";

  /** Display label, null for an unnamed scene. */
  readonly name: string | null;

  /** What happens in it. */
  readonly staging: IAutoMovieCompilerUse<IAutoMovieStaging>;

  /**
   * Its lights and everything that stands there, or `null` for none. A thing in it
   * stops no body by itself: a body of the staging that names the environment or
   * one of its placements does.
   */
  readonly environment: IAutoMovieCompilerUse<IAutoMovieEnvironmentDeclaration> | null;
}
