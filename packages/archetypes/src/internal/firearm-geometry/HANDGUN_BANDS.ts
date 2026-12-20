import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * Cited bands left free by handgun models, by frame. All published figures live
 * in `HANDGUN_MODELS` and `HANDGUN_SIGHTS`; unmeasured dimensions require
 * explicit author inputs.
 */
export const HANDGUN_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHandgun.Frame,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeHandgun.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  fullSize: {},
  compact: {},
  revolver: {},
  flintlock: {},
};
