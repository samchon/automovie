import type { AutoMovieArchetypeWeaponLoop } from "../../weapons/AutoMovieArchetypeWeaponLoop";

/** The strap's length, metres, by kind: estimates. */
export const WEAPON_LOOP_STRAP: Readonly<
  Record<AutoMovieArchetypeWeaponLoop.Kind, number>
> = {
  belt: 0.08,
  back: 0.2,
};
