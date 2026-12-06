import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeFireRing } from "../../nature/AutoMovieArchetypeFireRing";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const FIRE_RING_UNITS: Readonly<Record<AutoMovieArchetypeFireRing.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  diameter: "m",
  height: "m",
  wall: "m",
  mass: "kg",
};
