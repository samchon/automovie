import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { HOLSTER_SLOTS } from "../costume-fittings/HOLSTER_SLOTS";
import { HOLSTER_BOX_SOURCE } from "./HOLSTER_BOX_SOURCE";

/**
 * Cited non-provisional bands for carriers by kind. Unmeasured dimensions must
 * be supplied explicitly.
 */
export const HOLSTER_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHolster.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  holster: {},
  scabbard: {},
  sheath: {},
  quiver: {},
  pouch: {
    length: AutoMovieArchetypeBand.metres(
      7.7 * AutoMovieArchetypeUnits.INCH,
      7.7 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_BOX_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      1.6 * AutoMovieArchetypeUnits.INCH,
      1.6 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_BOX_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      5.8 * AutoMovieArchetypeUnits.INCH,
      5.8 * AutoMovieArchetypeUnits.INCH,
      HOLSTER_BOX_SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      8.5 * AutoMovieArchetypeUnits.INCH,
      `${HOLSTER_BOX_SOURCE}: the flap's width at its bottom`,
    ),
    slots: {
      unit: "",
      minimum: 1,
      maximum: HOLSTER_SLOTS.pouch!.capacity,
      whole: true,
      source: HOLSTER_BOX_SOURCE,
    },
  },
};
