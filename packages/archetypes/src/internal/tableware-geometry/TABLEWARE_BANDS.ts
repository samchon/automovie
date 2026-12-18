import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { TABLEWARE_SAUCER_SOURCE } from "./TABLEWARE_SAUCER_SOURCE";

/**
 * The saucer's 0.12 metre diameter, 0.014 metre height and 0.106 kilogram
 * mass. Plate and platter use complete catalogue rows.
 */
export const TABLEWARE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTableware.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeTableware.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  plate: {},
  platter: {},
  saucer: {
    diameter: AutoMovieArchetypeBand.metres(0.12, 0.12, TABLEWARE_SAUCER_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.014, 0.014, TABLEWARE_SAUCER_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.106,
      0.106,
      TABLEWARE_SAUCER_SOURCE,
    ),
  },
};
