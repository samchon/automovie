import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeVessel } from "../../props/container/AutoMovieArchetypeVessel";

export const VESSEL_UNITS: Readonly<
  Record<
    AutoMovieArchetypeVessel.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  diameter: "m",
  height: "m",
  mass: "kg",
};
