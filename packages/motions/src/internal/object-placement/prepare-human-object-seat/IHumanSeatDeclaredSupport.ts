import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The affordances a seat names for its sitter's sides: where each is placed,
 * which affordance it is and its world frame.
 */
export interface IHumanSeatDeclaredSupport {
  /**
   * Each named affordance's point in the world.
   */
  at: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /**
   * Each named affordance's id.
   */
  ids: Partial<Record<AutoMovieHumanSide, string>>;

  /**
   * Each named affordance's frame in the world and the width across its grip.
   */
  frames: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanSeated.IHandhold>
  >;
}
