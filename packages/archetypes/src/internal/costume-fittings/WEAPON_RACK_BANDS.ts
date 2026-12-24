import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/** No range of a weapon rack was read at a source. */
export const WEAPON_RACK_BANDS: Readonly<
  Partial<
    Record<AutoMovieArchetypeWeaponRack.Dimension, IAutoMovieModelBand>
  >
> = {};
