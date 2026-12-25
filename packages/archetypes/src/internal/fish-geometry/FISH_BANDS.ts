import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** The adult rainbow trout's (Oncorhynchus mykiss) total length. */
export const FISH_BANDS: Readonly<
  Record<AutoMovieArchetypeFish.DrawnDimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.254,
    0.381,
    {
      type: "web",
      title: "Missouri Department of Conservation, Field Guide, Rainbow Trout",
      address: "https://mdc.mo.gov/discover-nature/field-guide/rainbow-trout",
      reads: "total length 10 to 15 in (254 to 381 mm)",
    },
  ),
};
