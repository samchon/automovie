import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";

/**
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeHolster.Kind, string>> = {
  holster: "belt holster",
  scabbard: "scabbard",
  sheath: "sheath",
  quiver: "quiver",
  pouch: "cartridge box",
};

export const StageCarrierConstructionData = {
  NAMES,
} as const;
