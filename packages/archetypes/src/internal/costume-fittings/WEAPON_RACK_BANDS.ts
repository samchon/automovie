import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWeaponRack } from "../../weapons/AutoMovieArchetypeWeaponRack";

/** The band of the dimension a stand leaves. */
export const WEAPON_RACK_BANDS: Readonly<
  Partial<
    Record<AutoMovieArchetypeWeaponRack.Dimension, IAutoMovieArchetypeBand>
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
