import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePoolEdge } from "../../sport/field/AutoMovieArchetypePoolEdge";

/** Each pool edge dimension's unit. */
export const POOL_EDGE_UNITS: Readonly<
  Record<AutoMovieArchetypePoolEdge.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  freeboard: "m",
  poolDepth: "m",
  ledgeDepth: "m",
  ledgeWidth: "m",
  platformHeight: "m",
  platformSize: "m",
  gripHeight: "m",
  slope: "degrees",
  mass: "kg",
};
