import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { BOWL_LIMITS } from "./BOWL_LIMITS";
import { FOOD_BAG_LIMITS } from "./FOOD_BAG_LIMITS";
import { SCOOP_LIMITS } from "./SCOOP_LIMITS";

/** The limits of each kind, which reports a measurement of another kind. */
export const PET_BOWL_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypePetBowl.Kind,
    IAutoMovieModelOption<AutoMovieArchetypePetBowl.Dimension>
  >
> = {
  bowl: { limits: BOWL_LIMITS },
  foodScoop: { limits: SCOOP_LIMITS },
  foodBag: { limits: FOOD_BAG_LIMITS },
};
