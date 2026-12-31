import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import type { INoiseSlope2 } from "./INoiseSlope2";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";
import { createGradientNoise2Slope } from "./createGradientNoise2Slope";
import { prepareNoiseOctaves } from "./prepareNoiseOctaves";

/**
 * Octaves of gradient noise, each twice as fine and `roughness` times as high as
 * the one before, over the sum of their amplitudes.
 */
export function createFractalNoise2Slope(
  seed: string,
  octaves: number,
  roughness: number,
): (x: number, y: number) => INoiseSlope2 {
  const { layers, total, finest } = prepareNoiseOctaves(
    seed,
    octaves,
    roughness,
    createGradientNoise2Slope,
  );
  return (x: number, y: number): INoiseSlope2 => {
    admitNoiseCoordinate("x", x, finest, GRADIENT_NOISE_2_BOUND);
    admitNoiseCoordinate("y", y, finest, GRADIENT_NOISE_2_BOUND);
    let sum: number = 0;
    let sumX: number = 0;
    let sumY: number = 0;
    let frequency: number = 1;
    let amplitude: number = 1;
    for (const layer of layers) {
      const slope: INoiseSlope2 = layer(x * frequency, y * frequency);
      sum += amplitude * slope.value;
      sumX += amplitude * frequency * slope.x;
      sumY += amplitude * frequency * slope.y;
      frequency *= 2;
      amplitude *= roughness;
    }
    return {
      value: Math.max(-1, Math.min(1, sum / total)),
      x: sumX / total,
      y: sumY / total,
    };
  };
}
