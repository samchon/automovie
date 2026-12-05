import type { IAutoMovieHandAnthropometry } from "@automovie/interface";

/**
 * A finger's depth through the loop, millimetres: the larger of the two bounds
 * its girth and breadth set on a joint's depth, the square root of the girth
 * squared over four less the breadth squared, as the human figure's digit box
 * takes it, so the loop admits the finger.
 */
export function depthDrinkwareBandsData(finger: IAutoMovieHandAnthropometry.IJoint): number {
  return Math.sqrt(finger.girth ** 2 / 4 - finger.breadth ** 2);
}
