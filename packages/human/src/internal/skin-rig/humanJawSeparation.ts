import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

import { humanJawCircleDistance } from "./humanJawCircleDistance";

/**
 * Absolute 3D ruler distance, including the neutral interedge offset.
 *
 * It holds at any angle, also at one that the jaw does not reach.
 */
export function humanJawSeparation(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  flexion: number,
): number {
  if (jaw.type === "chord")
    throw new Error("The jaw has no registered upper incisal edge.");

  if (flexion === 0) return jaw.neutral;
  if (flexion === jaw.flexionLimit) return jaw.maximum;
  return humanJawCircleDistance(jaw, flexion * (Math.PI / 180));
}
