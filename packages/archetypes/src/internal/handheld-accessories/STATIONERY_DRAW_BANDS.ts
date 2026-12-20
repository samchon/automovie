import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { STATIONERY_MAP_SOURCE } from "./STATIONERY_MAP_SOURCE";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/**
 * Free dimensions by saved kind. Clipboard geometry and mass come from the
 * catalogue.
 */
export const STATIONERY_DRAW_BANDS: Readonly<
  Record<StationeryDrawKind, Readonly<Partial<Record<StationeryDrawDimension, IAutoMovieModelBand>>>>
> = {
  book: {},
  paper: {},
  pen: {},
  clipboard: {},
  map: {
    width: AutoMovieArchetypeBand.metres(0.11, 0.11, STATIONERY_MAP_SOURCE),
    length: AutoMovieArchetypeBand.metres(0.25, 0.25, STATIONERY_MAP_SOURCE),
  },
};
