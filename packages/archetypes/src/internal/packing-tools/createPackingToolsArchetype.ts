import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { createBoxCutter } from "./createBoxCutter";
import { createPackingTapeDispenser } from "./createPackingTapeDispenser";

/** Build one packing-tool kind through its own builder. */
export function createPackingToolsArchetype(
  params: AutoMovieArchetypePackingTools.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  AutoMovieArchetypePackingTools.Dimension
> {
  switch (params.kind) {
    case "boxCutter":
      return createBoxCutter(params, seed);
    case "packingTapeDispenser":
      return createPackingTapeDispenser(params, seed);
  }
}
