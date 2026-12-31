import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";
import { rangesWheelchairRecipe } from "./rangesWheelchairRecipe";

/** The ranges each read model states, under the names of `WHEELCHAIR_RECIPE_MODELS`. */
export const WHEELCHAIR_RECIPE_RANGES: Readonly<
  Record<
    AutoMovieArchetypeWheelchair.Kind,
    Readonly<
      Record<
        string,
        Readonly<
          Partial<Record<AutoMovieArchetypeWheelchair.Dimension, IAutoMovieModelBand>>
        >
      >
    >
  >
> = {
  selfPropelled: rangesWheelchairRecipe("selfPropelled"),
  transport: rangesWheelchairRecipe("transport"),
};
