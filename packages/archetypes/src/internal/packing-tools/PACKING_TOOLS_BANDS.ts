import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** No size has a measured range; every one is an estimate that an author can state over. */
export const PACKING_TOOLS_BANDS: Readonly<
  Record<
    AutoMovieArchetypePackingTools.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePackingTools.Dimension, IAutoMovieModelBand>>>
  >
> = {
  boxCutter: {},
  packingTapeDispenser: {},
};
