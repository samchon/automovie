import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

/** Linear energy corresponding to the BS.1770-5 −70 LUFS absolute gate: `10^((-70 + 0.691) / 10)`. */
const ABSOLUTE_GATE_ENERGY: number =
  AutoMovieGeometryBinary64Operations.powBinary64(10, (-70 + 0.691) / 10);

/** Linear energy ratio corresponding to the BS.1770-5 −10 LU relative gate (`10^-1`). */
const RELATIVE_GATE_RATIO: number = 0.1;

/*
 * BS.1770-5 gating: absolute at −70 LUFS, then relative 10 LU below the
 * loudness of the blocks that passed; null when none passes.
 */
export function gatedLoudness(blocks: readonly number[]): number | null {
  const absolute: number[] = [];
  let absSum: number = 0;
  for (let i: number = 0; i < blocks.length; ++i) {
    const energy: number = blocks[i]!;
    if (energy >= ABSOLUTE_GATE_ENERGY) {
      absolute.push(energy);
      absSum += energy;
    }
  }
  if (absolute.length === 0) return null;
  const relativeEnergy: number = (absSum / absolute.length) * RELATIVE_GATE_RATIO;
  let relSum: number = 0;
  let relCount: number = 0;
  for (let i: number = 0; i < absolute.length; ++i) {
    const energy: number = absolute[i]!;
    if (energy >= relativeEnergy) {
      relSum += energy;
      ++relCount;
    }
  }
  return -0.691 + (10 * AutoMovieGeometryMath.log(relSum / relCount)) / Math.LN10;
}
