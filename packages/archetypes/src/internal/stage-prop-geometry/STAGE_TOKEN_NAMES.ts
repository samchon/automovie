import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";

/**
 * The readable name of each kind.
 */
export const STAGE_TOKEN_NAMES: Readonly<Record<AutoMovieArchetypeProjectile.Kind, string>> = {
  ball: "musket ball",
  arrow: "arrow",
  bolt: "crossbow bolt",
  roundShot: "round shot",
  grenade: "hand grenade",
  cartridge: "musket cartridge",
  stone: "throwing stone",
};
