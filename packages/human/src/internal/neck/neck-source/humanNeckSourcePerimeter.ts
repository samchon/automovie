import type { IAutoMovieHumanNeckPrior } from "@automovie/interface";

import { humanNeckSourceEven } from "./humanNeckSourceEven";
import { humanNeckSourceOdd } from "./humanNeckSourceOdd";

/**
 * Retained XZ polygon normalization; it is not the nonplanar row's 3D length.
 */
export function humanNeckSourcePerimeter(
  ring: IAutoMovieHumanNeckPrior.IRing,
  aspect: number,
  order: number,
): number {
  let sum: number = 0;
  let previous: [number, number] = [
    aspect * humanNeckSourceEven(ring.x, 0),
    humanNeckSourceOdd(ring.z, 0),
  ];
  for (let j: number = 1; j <= order; j++) {
    const phase: number = (2 * Math.PI * j) / order;
    const next: [number, number] = [
      aspect * humanNeckSourceEven(ring.x, phase),
      humanNeckSourceOdd(ring.z, phase),
    ];
    sum += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
    previous = next;
  }
  return sum;
}
