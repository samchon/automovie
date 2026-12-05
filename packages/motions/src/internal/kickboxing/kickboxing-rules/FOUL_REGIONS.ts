import type { AutoMovieHumanoidRegion } from "@automovie/interface";

/**
 * Regions a strike may not target (GLORY §5.07 A.2 the back of the head or
 * the back, A.3 the groin).
 */
export const FOUL_REGIONS: readonly AutoMovieHumanoidRegion[] = [
  "headBack",
  "nape",
  "upperBack",
  "lowerBack",
  "kidneyLeft",
  "kidneyRight",
  "groin",
];
