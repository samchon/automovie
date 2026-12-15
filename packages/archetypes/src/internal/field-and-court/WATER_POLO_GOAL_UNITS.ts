import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeWaterPoloGoal } from "../../sport/field/AutoMovieArchetypeWaterPoloGoal";

/** Units of each assembled water polo goal reference figure. */
export const WATER_POLO_GOAL_UNITS: Readonly<
  Record<
    AutoMovieArchetypeWaterPoloGoal.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  height: "m",
  bar: "m",
  depth: "m",
  mass: "kg",
};
