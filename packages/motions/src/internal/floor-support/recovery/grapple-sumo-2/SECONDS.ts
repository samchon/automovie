import type { Kind as GrappleSumoKind } from "../grapple-sumo/Kind";

/**
 * Each scene's default length, seconds (provisional).
 */
export const SECONDS: Readonly<Record<GrappleSumoKind, number>> = {
  oshiDashi: 4.5,
  yoriKiri: 5,
  uwateNage: 4,
};
