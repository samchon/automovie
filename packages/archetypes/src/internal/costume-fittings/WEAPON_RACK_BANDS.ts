import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/** Cited non-provisional bands for weapon racks; unstated dimensions must be authored. */
export const WEAPON_RACK_BANDS: Readonly<
  Partial<
    Record<AutoMovieArchetypeWeaponRack.Dimension, IAutoMovieModelBand>
  >
> = {};
