import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { createGradientNoise2 } from "./createGradientNoise2";
import { prepareNoiseOctaves } from "./prepareNoiseOctaves";

/**
 * Octaves of gradient noise, without their slope. The value equals that of
 * createFractalNoise2Slope.
 */
export function createFractalNoise2(
  seed: string,
  octaves: number,
  roughness: number,
): (x: number, y: number) => number {
  const { layers, total, finest } = prepareNoiseOctaves(
    seed,
    octaves,
    roughness,
    createGradientNoise2,
  );
  return (x: number, y: number): number => {
    admitNoiseCoordinate("x", x, finest, GRADIENT_NOISE_2_BOUND);
    admitNoiseCoordinate("y", y, finest, GRADIENT_NOISE_2_BOUND);
    let sum: number = 0;
    let frequency: number = 1;
    let amplitude: number = 1;
    for (const layer of layers) {
      sum += amplitude * layer(x * frequency, y * frequency);
      frequency *= 2;
      amplitude *= roughness;
    }
    return Math.max(-1, Math.min(1, sum / total));
  };
}
