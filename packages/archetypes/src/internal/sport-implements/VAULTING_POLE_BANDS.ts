import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";

/** The band of each free vaulting pole dimension. */
export const VAULTING_POLE_BANDS: Readonly<
  Partial<Record<Exclude<AutoMovieArchetypeVaultingPole.Dimension, "length">, IAutoMovieModelBand>>
> = {
  rating: AutoMovieArchetypeBand.of(
    "kg",
    55 * AutoMovieArchetypeUnits.POUND,
    220 * AutoMovieArchetypeUnits.POUND,
    {
      type: "web",
      title: "UCS Spirit vaulting poles",
      address: "https://ucsspirit.com/products/ucs-spirit-vaulting-poles",
      reads: "poles rated from 55 to 220 lb",
    },
  ),
};
