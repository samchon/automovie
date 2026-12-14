import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  prepareHumanJacobianVelocity,
} from "../../../arm-trajectory/kinematics/prepareHumanJacobianVelocity";

/**
 * A mass segment, its bone's place in the posed list, and its point's velocity
 * when the variable moves it.
 */
export interface ISegment {
  index: number;
  point: IAutoMovieVector3;
  mass: number;
  velocity: ReturnType<typeof prepareHumanJacobianVelocity>;
}
