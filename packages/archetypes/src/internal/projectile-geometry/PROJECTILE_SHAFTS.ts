import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { STAGE_TOKEN_NAMES } from "../stage-prop-geometry/STAGE_TOKEN_NAMES";

/** What each kind of shaft has where its author says nothing. */
export const PROJECTILE_SHAFTS: Readonly<
  Record<
    AutoMovieArchetypeProjectile.ShaftKind,
    Readonly<AutoMovieArchetypeProjectile.IShaft>
  >
> = {
  arrow: { name: STAGE_TOKEN_NAMES.arrow, headed: false, vanes: 3 },
  bolt: { name: STAGE_TOKEN_NAMES.bolt, headed: true, vanes: 2 },
};
