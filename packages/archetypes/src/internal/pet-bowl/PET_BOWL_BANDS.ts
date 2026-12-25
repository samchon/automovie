import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";

/** No size has a measured range; every one is an estimate that an author can state over. */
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
