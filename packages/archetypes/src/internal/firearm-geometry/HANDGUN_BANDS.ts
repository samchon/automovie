import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * No range of a handgun was read at a source. Published figures live in
 * `HANDGUN_MODELS` and `HANDGUN_SIGHTS`; every other dimension is the author's.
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
