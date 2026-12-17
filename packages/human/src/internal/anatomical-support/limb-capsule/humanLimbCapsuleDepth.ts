import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Distance from a point to the nearest skin sample: the skin's depth there.
 *
 * @param p The point, metres.
 * @param skin Skin samples, metres, three numbers each.
 * @returns The distance, metres; infinity for no sample.
 */
export function humanLimbCapsuleDepth(
  p: AutoMovieVector3Tuple,
  skin: Float64Array,
): number {
  let best: number = Infinity;
  for (let i: number = 0; i < skin.length; i += 3) {
    const x: number = skin[i]! - p[0];
    const y: number = skin[i + 1]! - p[1];
    const z: number = skin[i + 2]! - p[2];
    const d: number = x * x + y * y + z * z;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
