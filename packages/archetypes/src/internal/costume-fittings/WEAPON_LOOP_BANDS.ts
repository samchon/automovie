import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/** No range of a weapon loop was read at a source. */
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
