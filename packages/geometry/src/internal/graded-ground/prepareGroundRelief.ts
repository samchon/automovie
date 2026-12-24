import type { IAutoMovieHeightRule } from "@automovie/interface";

import { GRADIENT_NOISE_2_CURVATURE } from "../gradient-noise/GRADIENT_NOISE_2_CURVATURE";
import type { INoiseSlope2 } from "../gradient-noise/INoiseSlope2";
import { createFractalNoise2Slope } from "../gradient-noise/createFractalNoise2Slope";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";

/**
 * Prepare the ground before grading.
 *
 * An octave of cell `c` and height `a` bends by at most `a / c^2` times the
 * bound of one octave of unit noise, and the octaves' bounds add up.
 */
export function prepareGroundRelief(
  relief: IAutoMovieHeightRule.IGraded["relief"],
): IGroundRelief {
  if (relief.kind === "plane") {
    const { originHeight, slopeX, slopeZ }: IAutoMovieHeightRule.IPlane = relief;
    return {
      at: (x: number, z: number): IGroundSlope => ({
        value: originHeight + slopeX * x + slopeZ * z,
        x: slopeX,
        z: slopeZ,
      }),
      curvature: 0,
    };
  }
  const {
    amplitude,
    mean,
    octaves,
    originX,
    originZ,
    roughness,
    seed,
    wavelength,
  }: IAutoMovieHeightRule.INoise = relief;
  const noise: (x: number, y: number) => INoiseSlope2 =
    createFractalNoise2Slope(seed, octaves, roughness);
  let total: number = 0;
  let bend: number = 0;
  for (
    let o: number = 0, share: number = 1, finer: number = 1;
    o < octaves;
    ++o
  ) {
    total += share;
    bend += share * finer * finer;
    share *= roughness;
    finer *= 2;
  }
  const rate: number = amplitude / wavelength;
  return {
    at: (x: number, z: number): IGroundSlope => {
      const slope: INoiseSlope2 = noise(
        (x - originX) / wavelength,
        (z - originZ) / wavelength,
      );
      return {
        value: mean + amplitude * slope.value,
        x: rate * slope.x,
        z: rate * slope.y,
      };
    },
    curvature:
      (Math.abs(rate) / wavelength) * GRADIENT_NOISE_2_CURVATURE * (bend / total),
  };
}
