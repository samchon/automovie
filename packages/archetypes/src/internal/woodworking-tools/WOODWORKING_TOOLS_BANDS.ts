import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";

/** No kind has a sourced measurement range; every measurement is an estimate. */
export const WOODWORKING_TOOLS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeWoodworkingTool.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeWoodworkingTool.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  sandingBlock: {},
  measuringTape: {},
  chisel: {},
};
