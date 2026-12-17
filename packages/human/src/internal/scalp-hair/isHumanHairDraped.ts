import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

/**
 * Report whether a cut bends over the head instead of standing on it.
 *
 * A straight crop or short cut to 18 mm keeps the planar cards whose coverage
 * the pilot inspected. A longer fibre would leave the curved scalp, a bob hangs
 * to its level and a curl winds its guide.
 */
export function isHumanHairDraped(
  hair: Pick<IAutoMovieHumanScalpHair, "curl" | "length" | "style">,
): boolean {
  return hair.style === "bob" || hair.length > 18 || hair.curl !== "I";
}
