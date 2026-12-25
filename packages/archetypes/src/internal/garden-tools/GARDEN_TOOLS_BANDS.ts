import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

/** No source gives a tool a range, so its sizes are estimates that an author can state over. */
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
