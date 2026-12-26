import { AutoMovieGeometryMath } from "@automovie/geometry";

/*
 * BS.1770-5 gating: absolute at −70 LUFS, then relative 10 LU below the
 * loudness of the blocks that passed; null when none passes.
 */
export function gatedLoudness(blocks: readonly number[]): number | null {
  function loudness(energy: number): number {
    return energy <= 0
      ? -Infinity
      : -0.691 + (10 * AutoMovieGeometryMath.log(energy)) / Math.LN10;
  }
  const absolute: number[] = [];
  let absSum: number = 0;
  for (let i: number = 0; i < blocks.length; ++i) {
    const energy: number = blocks[i]!;
    if (loudness(energy) >= -70) {
      absolute.push(energy);
      absSum += energy;
    }
  }
  if (absolute.length === 0) return null;
  const relative: number = loudness(absSum / absolute.length) - 10;
  let relSum: number = 0;
  let relCount: number = 0;
  for (let i: number = 0; i < absolute.length; ++i) {
    const energy: number = absolute[i]!;
    if (loudness(energy) >= relative) {
      relSum += energy;
      ++relCount;
    }
  }
  return loudness(relSum / relCount);
}
