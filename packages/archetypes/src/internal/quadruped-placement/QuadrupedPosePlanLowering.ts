import type { IAutoMovieTransform } from "@automovie/interface";

import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";
import type { QuadrupedPosePlanGoals } from "./QuadrupedPosePlanGoals";
import type { QuadrupedPosePlanLimbs } from "./QuadrupedPosePlanLimbs";

/**
 * A prepared angle resolver shared by the public sampler and compatibility
 * adapter.
 */
export type QuadrupedPosePlanLowering = (
  root?: IAutoMovieTransform,
  limbs?: QuadrupedPosePlanLimbs,
  axial?: QuadrupedPosePlanGoals,
) => IQuadrupedPosePlanState;
