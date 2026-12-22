import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** No kind has a sourced measurement range; every measurement is authored. */
export const PACKING_TOOLS_BANDS: Readonly<
  Record<
    AutoMovieArchetypePackingTools.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePackingTools.Dimension, IAutoMovieModelBand>>>
  >
> = {
  boxCutter: {},
  packingTapeDispenser: {},
};
