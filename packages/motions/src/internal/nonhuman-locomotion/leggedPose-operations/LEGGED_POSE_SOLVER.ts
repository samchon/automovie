import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionChainFabrik } from "@automovie/interface";

/**
 * The FABRIK seed budget of a limb's reach: Aristidou & Lasenby (2011)
 * converges to film-refinement scale in ~10-24 passes, and the exact
 * two-link closure (`finish` / `prepareLeggedArticulationClosure`) closes
 * the remaining miss analytically to machine precision.
 */
export const LEGGED_POSE_SOLVER: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: 24,
  tolerance: AutoMovieEngineFilmTolerance.REFINEMENT,
};
