import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";

/**
 * A joint rotation's two Euler readings.
 */
export type IHingeCharts = (
  q: IAutoMovieQuaternion,
) => AutoMovieCoreMotionKinematics.IHingedChainJointCharts;
