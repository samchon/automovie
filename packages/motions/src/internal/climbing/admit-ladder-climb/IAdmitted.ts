import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An admitted entry.
 */
export interface IAdmitted {
  /**
   * The hands' first rung, 1 the lowest.
   */
  hands: number;

  /**
   * Each hand's lateral place in the ladder's frame, metres, `x` left.
   */
  lane: Record<AutoMovieHumanSide, number>;

  /**
   * Each foot's lateral place in the ladder's frame, metres, `x` left.
   */
  feet: Record<AutoMovieHumanSide, number>;

  /**
   * Each foot's toes on the floor at the entry, world metres.
   */
  toes: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * The defaults the admission read, for the plan's report.
   */
  defaults: IAutoMovieMotionHumanDefault.IUse[];
}
