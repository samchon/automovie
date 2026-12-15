import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const MOBILITY_AID_UNITS: Readonly<
  Record<
    AutoMovieArchetypeMobilityAid.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  diameter: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};
