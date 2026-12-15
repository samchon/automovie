import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDrinkware } from "../../props/container/AutoMovieArchetypeDrinkware";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const DRINKWARE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeDrinkware.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  diameter: "m",
  handleDiameter: "m",
  handleOpening: "m",
  handleLoop: "m",
  stemLength: "m",
  stemDiameter: "m",
  baseDiameter: "m",
  neckDiameter: "m",
  mass: "kg",
};
