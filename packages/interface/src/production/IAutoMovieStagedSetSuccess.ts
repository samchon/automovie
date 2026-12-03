import type { IAutoMovieScene } from "../scene/IAutoMovieScene";
import type { IAutoMovieStagedSet } from "./IAutoMovieStagedSet";

/** Staging was coherent; the set is ready for blocking and performance. */
export interface IAutoMovieStagedSetSuccess {
  /** Discriminator. */
  success: true;

  /**
   * The composed scene: actors and set pieces at rest, cameras aimed, lights
   * lowered, and the staged space, fog and environment.
   */
  scene: IAutoMovieScene;

  /** One validated persistent coupling per mounted rider, in actor order. */
  mounts: IAutoMovieStagedSet.IMount[];

  /** Actor-owned ground windows admitted against the scene space. */
  supports?: readonly IAutoMovieStagedSet.ISuccessSupport[];
}
