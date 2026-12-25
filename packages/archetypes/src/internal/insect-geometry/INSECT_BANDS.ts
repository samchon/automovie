import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * The worker honey bee's (Apis mellifera) body length and fresh mass.
 */
export const INSECT_BANDS: Readonly<
  Record<AutoMovieArchetypeInsect.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.01,
    0.015,
    {
      type: "web",
      title: "Animal Diversity Web, Apis mellifera",
      address: "https://animaldiversity.org/accounts/Apis_mellifera/",
      reads: "sterile workers are smaller (adults 10-15 mm long)",
    },
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.00008,
    0.00012,
    {
      type: "web",
      title: "Frontiers in Sustainable Food Systems 6:864741 (2022)",
      address: "https://doi.org/10.3389/fsufs.2022.864741",
      reads: "Fig. 2, fresh masses of 77.6 to 188.6 mg; a stock worker takes 80 to 120 mg of them",
    },
  ),
};
