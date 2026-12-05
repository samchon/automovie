import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { STATIONERY_BOOK_SOURCE } from "./STATIONERY_BOOK_SOURCE";
import { STATIONERY_MAP_SOURCE } from "./STATIONERY_MAP_SOURCE";
import { STATIONERY_PAPER_SOURCE } from "./STATIONERY_PAPER_SOURCE";
import { STATIONERY_PEN_SOURCE } from "./STATIONERY_PEN_SOURCE";
import { STATIONERY_THICKNESS_SOURCE } from "./STATIONERY_THICKNESS_SOURCE";
import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";

/**
 * Free dimensions by saved kind. Clipboard geometry and mass come from the
 * catalogue.
 */
export const STATIONERY_DRAW_BANDS: Readonly<
  Record<StationeryDrawKind, Readonly<Partial<Record<StationeryDrawDimension, IAutoMovieArchetypeBand>>>>
> = {
  book: {
    width: AutoMovieArchetypeBand.metres(
      0.11,
      0.156,
      STATIONERY_BOOK_SOURCE,
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.178,
      0.234,
      STATIONERY_BOOK_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.009,
      0.039,
      STATIONERY_THICKNESS_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.17,
      0.34,
      "mass-market paperback mass, bookseller figures seen only in search results",
      true,
    ),
  },
  paper: {
    width: AutoMovieArchetypeBand.metres(
      0.21,
      0.216,
      STATIONERY_PAPER_SOURCE,
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.279,
      0.297,
      STATIONERY_PAPER_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.0001,
      0.0001,
      "80 g/m2 office paper is about 0.1 mm thick, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.0048,
      0.005,
      "80 g/m2 over the sheet's area, the grammage not read at a source",
      true,
    ),
  },
  pen: {
    length: AutoMovieArchetypeBand.metres(
      0.1445,
      0.149,
      STATIONERY_PEN_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.006,
      0.013,
      STATIONERY_PEN_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.005,
      0.01,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  clipboard: {},
  map: {
    width: AutoMovieArchetypeBand.metres(0.11, 0.11, STATIONERY_MAP_SOURCE),
    length: AutoMovieArchetypeBand.metres(0.25, 0.25, STATIONERY_MAP_SOURCE),
    thickness: AutoMovieArchetypeBand.metres(
      0.007,
      0.007,
      STATIONERY_MAP_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.089,
      0.09,
      STATIONERY_MAP_SOURCE,
      true,
    ),
  },
};
