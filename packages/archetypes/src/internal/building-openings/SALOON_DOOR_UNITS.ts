import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";

/**
 * Metres for the selected opening and leaf dimensions, and kilograms for
 * mass.
 */
export const SALOON_DOOR_UNITS: Readonly<
  Record<AutoMovieArchetypeSaloonDoor.Dimension, AutoMovieModelUnit>
> = {
  opening: "m",
  height: "m",
  thickness: "m",
  gap: "m",
  mass: "kg",
};
