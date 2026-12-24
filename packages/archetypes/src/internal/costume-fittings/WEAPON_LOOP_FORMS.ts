import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/** What each named loop is unless its author states another section or strap. */
export const WEAPON_LOOP_FORMS: Readonly<
  Record<
    AutoMovieArchetypeWeaponLoop.Kind,
    Readonly<
      { name: string } & Required<
        Pick<AutoMovieArchetypeWeaponLoop.IParams, "section" | "strapAt">
      >
    >
  >
> = {
  belt: { name: "belt loop", section: "round", strapAt: "above" },
  back: { name: "back sleeve", section: "square", strapAt: "middle" },
};
