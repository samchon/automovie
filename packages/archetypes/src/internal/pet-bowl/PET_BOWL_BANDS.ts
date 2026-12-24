import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";

/** No pet-bowl dimension has a measured range; every figure is authored. */
export const PET_BOWL_BANDS: Readonly<
  Record<
    AutoMovieArchetypePetBowl.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePetBowl.Dimension, IAutoMovieModelBand>>>
  >
> = {
  bowl: {},
  foodScoop: {},
  foodBag: {},
};
