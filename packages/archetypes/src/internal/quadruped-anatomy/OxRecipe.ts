import type { AutoMovieArchetypeOx } from "../../animals/AutoMovieArchetypeOx";

/*
 * The recipe values AutoMovieArchetypeOx publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/**
 * Radius/length ratios of coarse identifying rods; not anatomical
 * measurements.
 */
const CONSTRUCTION: Readonly<AutoMovieArchetypeOx.IConstruction> = {
  hornRadius: 0.06,
  earRadius: 0.07,
};

export const OxRecipe = {
  CONSTRUCTION,
} as const;
