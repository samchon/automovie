import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";

/** Each relay baton dimension's unit. */
export const RELAY_BATON_UNITS: Readonly<
  Record<AutoMovieArchetypeRelayBaton.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  wall: "m",
  mass: "kg",
};
