import type { IAutoMovieShotBound } from "../cinematics";
import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type { IAutoMovieStaging } from "../staging";
import type { IAutoMovieSceneMedium } from "./IAutoMovieSceneMedium";
import type { IAutoMovieScenePopulation } from "./IAutoMovieScenePopulation";
import type { IAutoMovieSceneSky } from "./IAutoMovieSceneSky";

/**
 * One named scene that shots look at.
 *
 * What moves, carries or is met is a body of the staging. A body that names a
 * model or another declaration of the module is drawn with it. One that states
 * its rig in place has no picture.
 */
export interface IAutoMovieScene extends IAutoMovieCompilerNode {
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

  /**
   * The scene from which this one goes on. A body of the same id and the same rig
   * that states no `start` then begins as it was there, with its speeds and its
   * loose parts. A body that the earlier scene does not have, or has with another
   * rig, begins as its own `start` or its rest says. Absent, every body does.
   */
  readonly continues?: IAutoMovieScene.IContinues;

  /** Participating air media authored for this scene. Absent or empty is clear air. */
  readonly media?: readonly IAutoMovieSceneMedium[];

  /**
   * Crowds that stand or move in it without being bodies of the staging. Absent or
   * empty, there is none.
   */
  readonly populations?: readonly IAutoMovieScenePopulation[];

  /** Physical sky and distant celestial illumination for this scene. Absent derives none. */
  readonly sky?: IAutoMovieSceneSky;
}

export namespace IAutoMovieScene {
  /** An earlier scene and its moment that is second 0 of the later one. */
  export interface IContinues {
    /** The earlier scene. It may go on from another one itself. */
    readonly scene: IAutoMovieCompilerUse<IAutoMovieScene>;

    /**
     * The moment on the clock of the earlier scene, whose second 0 is its beginning:
     * a second, a frame or a declared moment. The state is the one just before
     * it. One that the scene does not reach is told, and the end of the scene counts.
     */
    readonly at: IAutoMovieShotBound;
  }
}
