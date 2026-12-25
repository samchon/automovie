import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { FIRE_RING_RING } from "./FIRE_RING_RING";

/** The band of each free dimension, by kind. */
export const FIRE_RING_BANDS: Readonly<
  Record<
    AutoMovieArchetypeFireRing.Kind,
    Readonly<Record<AutoMovieArchetypeFireRing.Dimension, IAutoMovieModelValue>>
  >
> = {
  campground: {
    diameter: AutoMovieArchetypeBand.value(
      "m",
      30 * AutoMovieArchetypeUnits.INCH,
      FIRE_RING_RING,
    ),
    height: AutoMovieArchetypeBand.value(
      "m",
      8 * AutoMovieArchetypeUnits.INCH,
      FIRE_RING_RING,
    ),
    wall: AutoMovieArchetypeBand.value(
      "m",
      (3 / 16) * AutoMovieArchetypeUnits.INCH,
      FIRE_RING_RING,
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      42 * AutoMovieArchetypeUnits.POUND,
      FIRE_RING_RING,
    ),
  },
};
