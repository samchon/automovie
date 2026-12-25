import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";

/** Metres for every length and kilograms for the mass. */
export const SECTIONAL_DOOR_UNITS: Readonly<
  Record<AutoMovieArchetypeSectionalDoor.Dimension, AutoMovieModelUnit>
> = { width: "m", height: "m", thickness: "m", mass: "kg" };
