import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";

/**
 * Each model whole, the default first: closed length, open canopy and mass,
 * the Classic's 84 cm, 120 cm and 660 g and the Exec's 95.5 cm, 138 cm and
 * 910 g (BLUNT model comparison,
 * https://bluntumbrellas.com/pages/compare-model).
 */
export const UMBRELLA_MODELS: Readonly<
  Record<AutoMovieArchetypeUmbrella.Model, Readonly<Record<"length" | "canopy" | "mass", number>>>
> = {
  classic: { length: 0.84, canopy: 1.2, mass: 0.66 },
  exec: { length: 0.955, canopy: 1.38, mass: 0.91 },
};
