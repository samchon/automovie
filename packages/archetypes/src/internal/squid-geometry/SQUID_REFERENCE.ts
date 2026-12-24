import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";

/** An authored layout; no specimen was measured, and every value is a choice that its author may replace. */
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
