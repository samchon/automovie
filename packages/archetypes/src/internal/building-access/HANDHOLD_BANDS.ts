import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { HANDHOLD_SHARED } from "./HANDHOLD_SHARED";

/** The band of each free dimension, by kind. */
export const HANDHOLD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHandhold.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHandhold.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  pole: {
    ...HANDHOLD_SHARED,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3,
      6,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  strap: HANDHOLD_SHARED,
};
