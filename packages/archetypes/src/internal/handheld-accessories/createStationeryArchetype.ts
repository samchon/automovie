import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStationery } from "../../models/props/equipment/AutoMovieArchetypeStationery";
import { STATIONERY_PRODUCERS } from "./STATIONERY_PRODUCERS";
import { createPaperArchetype } from "./createPaperArchetype";

/** Build a saved book, sheet, pen, clipboard or folded map. */
export function createStationeryArchetype(
  params: AutoMovieArchetypeStationery.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStationery.Affordance,
  AutoMovieArchetypeStationery.Dimension
> {
  switch (params.kind) {
    case "paper":
      return createPaperArchetype({ ...params, format: "sheet" }, seed);
    case "map":
      return createPaperArchetype({ ...params, format: "foldedMap" }, seed);
    case "book":
      return STATIONERY_PRODUCERS.book(params, seed);
    case "pen":
      return STATIONERY_PRODUCERS.pen(params, seed);
    case "clipboard":
      return STATIONERY_PRODUCERS.clipboard(params, seed);
  }
}
