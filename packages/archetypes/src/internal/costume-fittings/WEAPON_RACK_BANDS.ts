import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";

/** The band of the dimension a stand leaves. */
export const WEAPON_RACK_BANDS: Readonly<
  Partial<
    Record<AutoMovieArchetypeWeaponRack.Dimension, IAutoMovieModelBand>
  >
> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    8,
    20,
    "the stands' pages read give no weight",
    true,
  ),
};
