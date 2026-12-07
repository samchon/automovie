import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { StationeryDrawDimension } from "./StationeryDrawDimension";

/** Units shared by each kind's bands and catalogue measurements. */
export const STATIONERY_DRAW_UNITS: Readonly<
  Record<StationeryDrawDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
};
