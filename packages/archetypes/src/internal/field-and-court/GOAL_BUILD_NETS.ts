import "@automovie/core";

import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/**
 * The fixed FIVB top heights for the men's and women's volleyball nets.
 */
export const GOAL_BUILD_NETS: typeof AutoMovieArchetypeGoal.NETS = {
  volleyballNet: { men: { height: 2.43 }, women: { height: 2.24 } },
};
