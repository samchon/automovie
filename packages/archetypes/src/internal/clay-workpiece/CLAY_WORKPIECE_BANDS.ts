import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/** No stage has a sourced measurement range; every measurement is authored. */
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
