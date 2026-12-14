import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionChain,
} from "@automovie/core";
import type { IAutoMovieMotionChainFabrik } from "@automovie/interface";

/**
 * The head's chain reach at a key: FABRIK, which spreads the bend along a
 * spine, until the head point lies within the film's refinement of its goal
 * (`AutoMovieCoreFilmTolerance.REFINEMENT`, a millimetre).
 */
export const HUMAN_HEAD_TARGET_CHAIN_KEY: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: AutoMovieCoreMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieCoreFilmTolerance.REFINEMENT,
};
