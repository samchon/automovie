import { IAutoMovieMotion, IAutoMovieSceneNode } from "@automovie/interface";

/**
 * A performance whose node and motion both resolved.
 */
export interface IPerformer {
  /**
   * Scene-node identity used in advisory note text.
   */
  name: string;

  /**
   * Borrowed staged placement folded with the sampled pose root.
   */
  node: IAutoMovieSceneNode;

  /**
   * Borrowed compiled motion sampled for this performance.
   */
  motion: IAutoMovieMotion;

  /**
   * Shot-local seconds subtracted before sampling the pose-local clock.
   */
  offset: number;
}
