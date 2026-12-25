import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/** No source gives a stage a range, so its sizes are estimates that an author can state over. */
export const CLAY_WORKPIECE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeClayWorkpiece.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeClayWorkpiece.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  mound: {},
  opened: {},
  cylinder: {},
  vessel: {},
};
