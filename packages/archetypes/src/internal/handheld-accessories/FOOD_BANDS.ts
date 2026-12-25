import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { FOOD_DRUMSTICK_SOURCE } from "../tableware-geometry/FOOD_DRUMSTICK_SOURCE";

/** The band of each free dimension, by kind. */
export const FOOD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeFood.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeFood.Dimension, IAutoMovieModelValue>>>
  >
> = {
  bread: {},
  apple: {},
  drumstick: {
    mass: AutoMovieArchetypeBand.value("kg", 0.13, FOOD_DRUMSTICK_SOURCE),
  },
};
