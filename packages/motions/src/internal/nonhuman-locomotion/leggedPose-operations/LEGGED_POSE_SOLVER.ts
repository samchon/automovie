import { AutoMovieEngineMotionChain } from "@automovie/engine";
import type { IAutoMovieMotionChainFabrik } from "@automovie/interface";

/**
 * The FABRIK budget of a limb's reach: a leg of four or five links holding
 * its sole's attitude converges more slowly than an aim, so it takes eight
 * times the aim's passes, to the reach's own tolerance.
 */
export const LEGGED_POSE_SOLVER: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: 8 * AutoMovieEngineMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieEngineMotionChain.REACH_TOLERANCE,
};
