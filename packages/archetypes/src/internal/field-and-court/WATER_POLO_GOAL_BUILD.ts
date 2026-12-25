import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";

/**
 * The floating goal behind its ruled mouth where the author states nothing
 * else. The sizes are estimates that an author can state over. The rules give
 * the mouth, the bars and the pocket's least depth.
 */
export const WATER_POLO_GOAL_BUILD: Readonly<AutoMovieArchetypeWaterPoloGoal.IBuild> = {
  rows: 8,
  columns: 23,
  rear: 0.66,
  float: { width: 0.14, height: 0.13, out: 0.11, sink: 0.03 },
  stay: { radius: 0.017, foot: 0.03 },
  cord: 0.003,
};
