import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";

/** One door for a car. The sizes are estimates that an author can state over. */
export const SECTIONAL_DOOR_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSectionalDoor.Dimension, number>
> = { width: 2.44, height: 2.13, thickness: 0.05, mass: 65 };
