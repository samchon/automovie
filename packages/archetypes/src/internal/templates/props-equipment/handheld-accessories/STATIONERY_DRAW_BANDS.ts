import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { STATIONERY_MAP_SOURCE } from "./STATIONERY_MAP_SOURCE";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/**
 * Free dimensions by kind. Clipboard geometry and mass come from the
 * catalogue.
 */
export const STATIONERY_DRAW_BANDS: Readonly<
  Record<StationeryDrawKind, Readonly<Partial<Record<StationeryDrawDimension, IAutoMovieModelValue>>>>
> = {
  book: {},
  paper: {},
  pen: {},
  clipboard: {},
  map: {
    width: AutoMovieArchetypeDraw.value("m", 0.11, STATIONERY_MAP_SOURCE),
    length: AutoMovieArchetypeDraw.value("m", 0.25, STATIONERY_MAP_SOURCE),
  },
};
