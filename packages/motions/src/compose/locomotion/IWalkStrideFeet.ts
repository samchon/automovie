import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/*
 * What `airborne` reads of an entry: whether each foot is planted.
 */
export interface IWalkStrideFeet {
  /*
   * The entry's feet.
   */
  feet: Record<
    AutoMovieHumanSide,
    Pick<IAutoMovieMotionHumanEntryState.IFoot, "planted">
  >;
}
