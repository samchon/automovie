import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRelayBaton } from "../../sport/equipment/AutoMovieArchetypeRelayBaton";

/** Each relay baton dimension's unit. */
export const RELAY_BATON_UNITS: Readonly<
  Record<AutoMovieArchetypeRelayBaton.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
