import type { IAutoMovieRandom } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { createRandom } from "../counter-random/createRandom";
import { GRADIENT_NOISE_3_BOUND } from "./GRADIENT_NOISE_3_BOUND";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { admitNoiseOctaves } from "./admitNoiseOctaves";
import { createGradientNoise3 } from "./createGradientNoise3";

export function createFractalNoise3(
  seed: string,
  octaves: number,
  roughness: number,
): (x: number, y: number, z: number) => number {
  admitNoiseOctaves(octaves, roughness);
  const base: IAutoMovieRandom = createRandom(seed);
  const layers: ((x: number, y: number, z: number) => number)[] = [];
  let total: number = 0;
  for (let o: number = 0, amplitude: number = 1; o < octaves; ++o) {
    layers.push(
      createGradientNoise3(
        o === 0 ? base.seed : base.stream("octave", String(o)).seed,
      ),
    );
    total += amplitude;
    amplitude *= roughness;
  }
  const finest: number = powBinary64(2, octaves - 1);
  return (x: number, y: number, z: number): number => {
    admitNoiseCoordinate("x", x, finest, GRADIENT_NOISE_3_BOUND);
    admitNoiseCoordinate("y", y, finest, GRADIENT_NOISE_3_BOUND);
    admitNoiseCoordinate("z", z, finest, GRADIENT_NOISE_3_BOUND);
    let sum: number = 0;
    let frequency: number = 1;
    let amplitude: number = 1;
    for (const layer of layers) {
      sum += amplitude * layer(x * frequency, y * frequency, z * frequency);
      frequency *= 2;
      amplitude *= roughness;
    }
    return Math.max(-1, Math.min(1, sum / total));
  };
}
