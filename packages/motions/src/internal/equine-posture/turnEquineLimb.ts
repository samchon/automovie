import type { AutoMovieQuadrupedLimb } from "@automovie/interface";

import { EQUINE_LIMB_LINKS } from "./EQUINE_LIMB_LINKS";

/** State a limb's four joint turns under its links' names. */
export function turnEquineLimb(
  limb: AutoMovieQuadrupedLimb,
  fold: readonly [number, number, number, number],
): Record<string, [number, number, number]> {
  return Object.fromEntries(
    EQUINE_LIMB_LINKS[limb].map(
      (link: string, index: number): [string, [number, number, number]] => [
        link,
        [fold[index]!, 0, 0],
      ],
    ),
  );
}
