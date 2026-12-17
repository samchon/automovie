import type { AutoMovieHumanHairColor } from "@automovie/interface";

/**
 * Colours whose strands differ, as the two swatches their strokes alternate
 * between.
 *
 * Gray hair is unpigmented fibres among pigmented ones. Its display swatch is
 * already the equal-area mean of these two in linear light, so a distant strip
 * filters back to that swatch. Brow paint, finer than a skin vertex, keeps it.
 */
export const HUMAN_HAIR_MIXTURES: Readonly<Partial<Record<
  AutoMovieHumanHairColor, readonly [AutoMovieHumanHairColor, AutoMovieHumanHairColor]
>>> = Object.freeze({ gray: Object.freeze(["white", "darkBrown"] as const) });
