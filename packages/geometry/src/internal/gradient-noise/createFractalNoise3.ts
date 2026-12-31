import { GRADIENT_NOISE_3_BOUND } from "./GRADIENT_NOISE_3_BOUND";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { createGradientNoise3 } from "./createGradientNoise3";
import { prepareNoiseOctaves } from "./prepareNoiseOctaves";

/**
 * Octaves of three-dimensional gradient noise, each twice as fine and
 * `roughness` times as high as the one before, over the sum of their amplitudes.
 */
export function createFractalNoise3(
  seed: string,
  octaves: number,
  roughness: number,
): (x: number, y: number, z: number) => number {
  const { layers, total, finest } = prepareNoiseOctaves(
    seed,
    octaves,
    roughness,
    createGradientNoise3,
  );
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
