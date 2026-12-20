import type { INoiseSlope2 } from "./INoiseSlope2";
import { createGradientNoise2Slope } from "./createGradientNoise2Slope";

/** One octave of gradient noise, without its slope. */
export function createGradientNoise2(
  seed: string,
): (x: number, y: number) => number {
  const noise: (x: number, y: number) => INoiseSlope2 =
    createGradientNoise2Slope(seed);
  return (x: number, y: number): number => noise(x, y).value;
}
