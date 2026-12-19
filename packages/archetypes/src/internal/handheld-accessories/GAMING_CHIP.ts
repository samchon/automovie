import type { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";

/**
 * A casino gaming chip: "The chips used in United States casinos typically
 * weigh about 10 grams" (English Wikipedia, Casino token, read 2026-11-21). No
 * read source gave the diameter or thickness, so the common 39 mm by 3.3 mm are
 * provisional estimates.
 */
export const GAMING_CHIP: Readonly<AutoMovieArchetypeGamingChip.IChip> = {
  diameter: 0.039,
  thickness: 0.0033,
  mass: 0.01,
};
