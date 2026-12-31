import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { ProceduralSeed } from "./ProceduralSeed";
import { proceduralNoise } from "./proceduralNoise";

const SHIFT: number = powerOfTwo(512);
const LEAST_NORMAL: number = powerOfTwo(-1022);

export function proceduralFractal(
  seed: ProceduralSeed,
  fractal: IAutoMovieProceduralPattern.IFractal,
  x: number,
  y: number,
  z: number,
): number {
  let sum: number = 0;
  let total: number = 0;
  let frequency: number = 1;
  let amplitude: number = 1;
  function latticeCoordinate(component: number): number {
    const scaled: number = component * frequency;
    // An overflowing product of two binary64 numbers has at most 106
    // significant bits and thus has zero fractional part and low word.
    return overflowsBinary64(scaled) ? 0 : scaled;
  }
  const { gain, octaves, layer, lacunarity }: IAutoMovieProceduralPattern.IFractal =
    fractal;
  // Every octave stays on a lattice vertex.
  if (
    (x === 0 && y === 0 && z === 0) ||
    (Number.isInteger(lacunarity) &&
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      Number.isInteger(z))
  )
    return 0;
  for (let octave: number = 0; octave < octaves; ++octave) {
    if (octave !== 0) {
      if (gain > 1) {
        // Divide both sums by the new largest weight before it can overflow.
        sum /= gain;
        total /= gain;
      } else {
        amplitude *= gain;
        if (amplitude === 0) break;
      }
      // A power of lacunarity can overflow before its product with a
      // small coordinate. Move exact powers of two into the point instead.
      let next: number = frequency * lacunarity;
      // Two shifts cover the product of two largest binary64 values.
      for (let shift: number = 0; next === Infinity && shift < 2; ++shift) {
        frequency /= SHIFT;
        x *= SHIFT;
        y *= SHIFT;
        z *= SHIFT;
        next = frequency * lacunarity;
      }
      // A positive factor is at least 2^-1074. Three shifts suffice
      // to restore a normal frequency even from the least normal one.
      for (let shift: number = 0; next < LEAST_NORMAL && shift < 3; ++shift) {
        frequency *= SHIFT;
        x /= SHIFT;
        y /= SHIFT;
        z /= SHIFT;
        next = frequency * lacunarity;
      }
      frequency = next;
    }
    if (frequency !== 0 && (x !== 0 || y !== 0 || z !== 0))
      sum +=
        amplitude *
        proceduralNoise(
          seed,
          layer + octave,
          latticeCoordinate(x),
          latticeCoordinate(y),
          latticeCoordinate(z),
        );
    total += amplitude;
  }
  return total === 0 ? 0 : sum / total;
}
