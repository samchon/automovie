import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * What `lieDown.plan` prepared for its `plants`.
 */
export interface ILieDownPinsPrepared {
  /**
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The stand's feet.
   */
  standing: IAutoMovieResolvedBones;

  /**
   * The feet where the first phase ends.
   */
  landing: IAutoMovieResolvedBones;
}
