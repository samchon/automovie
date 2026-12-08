import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  prepareHumanJacobianVelocity,
} from "../../../arm-trajectory/kinematics/prepareHumanJacobianVelocity";

/**
 * A mass segment, its bone's place in the posed list, and its point's velocity
 * under each variable.
 */
export interface ISegment {
  index: number;
  point: IAutoMovieVector3;
  mass: number;
  velocities: ReturnType<typeof prepareHumanJacobianVelocity>[];
}
