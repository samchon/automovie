import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieClip,
  IAutoMoviePropSpec,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Optional scene records assembled from the checked source geometry.
 */
export interface IBuildingAssembly {
  /**
   * One building graph and its visible model inventory.
   */
  environment: IAutoMovieBuiltEnvironment;

  /**
   * Module-local names of world-space attachment frames.
   */
  anchors: Record<string, IAutoMovieTransform>;

  /**
   * Live leaf placements, whose model and node identities agree.
   */
  props: IAutoMoviePropSpec[];

  /**
   * Scene-node rotation clips for the leaf's authored motion.
   */
  clips: IAutoMovieClip[];
}
