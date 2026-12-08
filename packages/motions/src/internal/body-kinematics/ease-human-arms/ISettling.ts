import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The hands that settle and the joints they settle from.
 */
export interface ISettling {
  /**
   * The sides entered off their trajectory.
   */
  sides: Partial<Record<AutoMovieHumanSide, true>>;

  /**
   * Their arm and digit joints as entered.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];
}
