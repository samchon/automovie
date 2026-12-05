import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPostureReach } from "./IHumanPostureReach";

/**
 * The lowering one leg asks of the root at current points, metres: the strict
 * horizontal reach refusal (`-Infinity`) first, then the hip's height over the
 * ankle against the leg's vertical reach, by Pythagoras. A hard reach (`width`
 * 0) asks the excess over that reach and reports a reach to spare as negative
 * slack. A soft reach eases the leg's vertical extent over the band below it,
 * `s(v) = (V - w) + w (1 - exp(-(v - (V - w)) / w))` for a hip `v` above the
 * band's start, so a hip rising through full extension straightens the knee
 * continuously, and measures slack to the band's start below it.
 * Parameter reach: The leg's reach.
 * Returns: The reader of the metres from the hip joint and the ankle, world
 * metres; `-Infinity` for an ankle horizontally at or beyond reach.
 */
export function prepareDropHumanPostureReach({
  limit,
  limitSquared,
  width,
}: IHumanPostureReach): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
) => number {
  return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number => {
    const dh: number = Math.hypot(hip.x - ankle.x, hip.z - ankle.z);
    if (dh >= limit) return -Infinity;
    const vertical: number = Math.sqrt(limitSquared - dh * dh);
    const v: number = hip.y - ankle.y;
    if (width <= 0) return v - vertical;
    const w: number = Math.min(width, vertical);
    const start: number = vertical - w;
    return v <= start
      ? v - start
      : v - (start + w * (1 - Math.exp(-(v - start) / w)));
  };
}
