import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { POLEARM_LANCE } from "./POLEARM_LANCE";
import { POLEARM_SPEAR_MASS_SOURCE } from "./POLEARM_SPEAR_MASS_SOURCE";

/** The cited band of each polearm's free dimension, by kind. */
export const POLEARM_BANDS: Readonly<
  Record<
    AutoMovieArchetypePolearm.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypePolearm.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  staff: {},
  spear: {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.8144,
      2.5798,
      POLEARM_SPEAR_MASS_SOURCE,
    ),
  },
  lance: {
    mass: AutoMovieArchetypeBand.value(
      "kg",
      POLEARM_LANCE.mass,
      POLEARM_LANCE.source,
    ),
  },
};
