import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const WEAPON_LOOP_KINDS: readonly AutoMovieArchetypeWeaponLoop.Kind[] = kindsOf<AutoMovieArchetypeWeaponLoop.Kind>(
  {
    belt: true,
    back: true,
  },
);
