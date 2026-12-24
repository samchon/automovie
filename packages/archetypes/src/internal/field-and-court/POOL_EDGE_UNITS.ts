import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";

/** Each pool edge dimension's unit. */
export const POOL_EDGE_UNITS: Readonly<
  Record<AutoMovieArchetypePoolEdge.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  freeboard: "m",
  poolDepth: "m",
  ledgeDepth: "m",
  ledgeWidth: "m",
  platformHeight: "m",
  platformSize: "m",
  gripHeight: "m",
  slab: "m",
  slope: "degrees",
  steepness: "degrees",
  fall: "m",
  deck: "m",
  ledge: "m",
  grip: "m",
  handRoom: "m",
  mass: "kg",
};
