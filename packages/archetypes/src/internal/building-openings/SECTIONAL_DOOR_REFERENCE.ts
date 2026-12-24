import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";

/** One authored door for a car. It was not measured. */
export const SECTIONAL_DOOR_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSectionalDoor.Dimension, number>
> = { width: 2.44, height: 2.13, thickness: 0.05, mass: 65 };
