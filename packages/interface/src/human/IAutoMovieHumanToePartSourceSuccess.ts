import type { IAutoMovieHumanToePart } from "./IAutoMovieHumanToePart";

/** A prepared toe source. */
export interface IAutoMovieHumanToePartSourceSuccess
  extends IAutoMovieHumanToePart.ISource {
  /** Discriminator of a prepared source. */
  success: true;
}
