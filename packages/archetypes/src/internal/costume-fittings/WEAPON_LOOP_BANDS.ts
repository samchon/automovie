import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/** The ranges read at a source, by kind. */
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
