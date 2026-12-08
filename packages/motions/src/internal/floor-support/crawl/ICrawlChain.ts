import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICrawlChainShape } from "./ICrawlChainShape";

/**
 * The chain built for one body standing.
 */
export interface ICrawlChain {
  /**
   * The chain with the feet's balls' middle at `mu` and the wrists' at
   * `wrist`, both along the heading in metres.
   */
  shape(mu: number, wrist: number): ICrawlChainShape;

  /**
   * The trunk's forward lean from the hips to the shoulders upright, degrees.
   */
  lean: number;

  /**
   * How far before the balls the wrists reach in the fold, metres.
   */
  folding: number;

  /**
   * How far before the balls the wrists reach in the plank, metres.
   */
  plank: number;

  /**
   * Each wrist from its flat palm, metres in the heading's frame.
   */
  wrists: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Each palm's lateral place under its shoulder, metres in the floor frame.
   */
  palms: Record<AutoMovieHumanSide, number>;

  /**
   * Each foot's ball standing, in the floor frame.
   */
  balls: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}
