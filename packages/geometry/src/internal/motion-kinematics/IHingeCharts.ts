import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";

/**
 * A joint rotation's two Euler readings.
 */
export type IHingeCharts = (
  q: IAutoMovieQuaternion,
) => AutoMovieGeometryMotionKinematics.IHingedChainJointCharts;
