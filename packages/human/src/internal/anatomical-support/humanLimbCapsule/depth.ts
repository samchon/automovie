import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function depth(p: AutoMovieVector3Tuple, skin: Float64Array): number {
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
