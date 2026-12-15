import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeShuttlecock } from "../../sport/ball/AutoMovieArchetypeShuttlecock";

/** The units of the shuttlecock values a caller fixes or lets the draw choose. */
export const SHUTTLECOCK_UNITS: Readonly<
  Record<
    AutoMovieArchetypeShuttlecock.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  corkDiameter: "m",
  featherLength: "m",
  skirtDiameter: "m",
  mass: "kg",
};
