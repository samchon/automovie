import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * What `OBSTACLE_SANDBAG` states of laid bags: three high and three wide, metres.
 */
export const SANDBAG_STACK: Readonly<{
  bags: number;
  height: number;
  width: number;
}> = {
  bags: 3,
  height: AutoMovieArchetypeUnits.FOOT,
  width: 2.5 * AutoMovieArchetypeUnits.FOOT,
};
