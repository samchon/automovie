import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/** Cited non-provisional bands by kind; unmeasured loop dimensions must be authored. */
export const WEAPON_LOOP_BANDS: Readonly<
  Record<
    AutoMovieArchetypeWeaponLoop.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeWeaponLoop.Dimension,
          IAutoMovieModelBand
        >
      >
    >
  >
> = {
  belt: {},
  back: {},
};
