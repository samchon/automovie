import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

/**
 * A look's window after its quiet eye, with the reading that set it.
 */
export interface ILookQuieted {
  window: IAutoMovieMotionInfluence;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}
