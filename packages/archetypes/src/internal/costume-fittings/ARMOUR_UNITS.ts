import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/** Uses metres for lengths and kilograms for mass in bands and records. */
export const ARMOUR_UNITS: Readonly<
  Record<
    AutoMovieArchetypeArmour.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  width: "m",
  depth: "m",
  thickness: "m",
  pad: "m",
  mass: "kg",
};
