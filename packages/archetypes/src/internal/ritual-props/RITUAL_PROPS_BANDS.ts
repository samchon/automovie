import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";

/** No kind has a sourced measurement range; every measurement is an estimate. */
export const RITUAL_PROPS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRitualProps.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeRitualProps.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  meditationCushion: {},
  prayerMat: {},
  incenseStick: {},
  incenseBurner: {},
};
