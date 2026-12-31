import type { AutoMovieArchetypeSquid } from "../../../../templates/animals/AutoMovieArchetypeSquid";

/** One layout. Its sizes are estimates that an author can state over. */
export const SQUID_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSquid.Dimension, number>
> = {
  mantleLength: 0.25,
  mantleDiameter: 0.07,
  finSpan: 0.16,
  armLength: 0.1,
  tentacleLength: 0.2,
  mass: 0.45,
};
