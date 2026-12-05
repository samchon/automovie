import type { IAutoMovieTransform } from "@automovie/interface";

import type { QuadrupedPosePlanLimbs } from "./QuadrupedPosePlanLimbs";
import type { QuadrupedPosePlanGoals } from "./QuadrupedPosePlanGoals";
import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";

/**
 * A prepared angle resolver shared by the public sampler and compatibility
 * adapter.
 */
export type QuadrupedPosePlanLowering = (
  root?: IAutoMovieTransform,
  limbs?: QuadrupedPosePlanLimbs,
  axial?: QuadrupedPosePlanGoals,
) => IQuadrupedPosePlanState;
