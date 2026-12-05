import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";

/**
 * How much deeper than its reference a probe may lie in a shape, metres: the
 * skin the tangle and partner audits allow (`BUILT`) less the solver's own
 * `HUMAN_ARM_TRAJECTORY_TOLERANCE`, which a trajectory's reading admits past
 * every bound, so the deepest probe a trajectory is admitted with is the
 * audit's bound itself. A narrower allowance refused traces the audit admits (a
 * ring finger 6.6 mm into the trunk).
 */
export const HUMAN_ARM_TRAJECTORY_DEPTH: number =
  AutoMovieEngineFilmTolerance.SELF - HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
