import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";

/**
 * A joint rotation's two Euler readings.
 */
export type IHingeCharts = (
  q: IAutoMovieQuaternion,
) => AutoMovieEngineMotionKinematics.IHingedChainJointCharts;
