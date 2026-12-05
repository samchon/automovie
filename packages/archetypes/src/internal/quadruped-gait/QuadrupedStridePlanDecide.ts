import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

import type { IQuadrupedStridePlanStride } from "./IQuadrupedStridePlanStride";

/**
 * Choose the next stride from the route state at its decision and the stride
 * before it.
 */
export type QuadrupedStridePlanDecide = (
  state: AutoMovieArchetypeTrajectory.IState,
  from: IQuadrupedStridePlanStride,
) => IQuadrupedStridePlanStride;
