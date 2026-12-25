import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * The bands every class shares.
 */
export const CAR_BANDS_DATA_SHARED: Readonly<
  Record<"doorSwing", IAutoMovieModelBand>
> = {
  doorSwing: AutoMovieArchetypeBand.of(
    "degrees",
    60,
    70,
    {
      type: "web",
      title: "US patent 6817062 B2",
      address: "https://patents.google.com/patent/US6817062B2/en",
      reads: "a door hinge whose full opening is set at about 60 to 70 degrees",
    },
  ),
};
