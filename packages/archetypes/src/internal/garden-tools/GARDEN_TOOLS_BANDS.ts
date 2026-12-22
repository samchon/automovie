import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

/** No kind has a sourced measurement range; every measurement is authored. */
export const GARDEN_TOOLS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGardenTool.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeGardenTool.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  handTrowel: {},
  pruningShears: {},
  seedling: {},
  seedlingPlug: {},
  nurseryPot: {},
};
