import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeKendoArmour } from "../../sport/equipment/AutoMovieArchetypeKendoArmour";

/** Each kendo armour dimension's unit, which its band shares. */
export const KENDO_ARMOUR_UNITS: Readonly<
  Record<
    AutoMovieArchetypeKendoArmour.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
