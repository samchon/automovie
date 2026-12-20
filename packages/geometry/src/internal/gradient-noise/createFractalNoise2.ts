import type { INoiseSlope2 } from "./INoiseSlope2";
import { createFractalNoise2Slope } from "./createFractalNoise2Slope";

/** Octaves of gradient noise, without their slope. */
export function createFractalNoise2(
  seed: string,
  octaves: number,
  roughness: number,
): (x: number, y: number) => number {
  const noise: (x: number, y: number) => INoiseSlope2 =
    createFractalNoise2Slope(seed, octaves, roughness);
  return (x: number, y: number): number => noise(x, y).value;
}
