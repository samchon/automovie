import type { AutoMovieArchetypeSaloonDoor } from "../../architecture/building/AutoMovieArchetypeSaloonDoor";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Metres for the selected opening and leaf dimensions, and kilograms for
 * mass.
 */
export const SALOON_DOOR_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSaloonDoor.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  opening: "m",
  height: "m",
  thickness: "m",
  gap: "m",
  mass: "kg",
};
