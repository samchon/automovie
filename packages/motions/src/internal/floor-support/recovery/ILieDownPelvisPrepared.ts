import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/*
 * The `pelvisOf` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `pelvisOf`.
 */
export interface ILieDownPelvisPrepared {
  /**
   * Each foot's bearing socket, by its place among the sole's sockets.
   */
  bearing: Record<AutoMovieHumanSide, number>;

  /**
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
