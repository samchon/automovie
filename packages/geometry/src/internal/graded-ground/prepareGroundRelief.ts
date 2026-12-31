import type { IAutoMovieHeightRule } from "@automovie/interface";

import { GRADIENT_NOISE_2_CURVATURE } from "../gradient-noise/GRADIENT_NOISE_2_CURVATURE";
import type { INoiseSlope2 } from "../gradient-noise/INoiseSlope2";
import { createFractalNoise2Slope } from "../gradient-noise/createFractalNoise2Slope";
import { planeHeight } from "../surface-ground/planeHeight";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";
import { prepareGroundAxes } from "./prepareGroundAxes";
import { shapedRelief } from "./shapedRelief";

/**
 * Prepare the ground before grading.
 *
 * An octave of cell `c` and height `a` bends by at most `a / c^2` times the
 * bound of one octave of unit noise, and the octaves' bounds add up.
 */
export function prepareGroundRelief(
  relief: IAutoMovieHeightRule.IGraded["relief"],
  onLineRead?: (lineIndex: number) => void,
): IGroundRelief {
  if (relief.kind === "shaped") {
    const noiseRelief: IGroundRelief | null = relief.noise
      ? prepareGroundRelief(relief.noise)
      : null;
    return shapedRelief.prepare(relief, noiseRelief, onLineRead);
  }
  if (relief.kind === "plane") {
    const { originHeight, slopeX, slopeZ }: IAutoMovieHeightRule.IPlane = relief;
    return {
      at: (x: number, z: number): IGroundSlope => ({
        value: planeHeight(originHeight, slopeX, slopeZ, x, z),
        x: slopeX,
        z: slopeZ,
      }),
      curvature: 0,
    };
  }
  const {
    along,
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
  const axes = prepareGroundAxes({ x: originX, z: originZ }, along);
  return {
    at: (x: number, z: number): IGroundSlope => {
      const own: IAutoMovieHeightRule.IBedCorner = axes.own(x, z);
      const slope: INoiseSlope2 = noise(own.x / wavelength, own.z / wavelength);
      return {
        value: mean + amplitude * slope.value,
        ...axes.climb(rate * slope.x, rate * slope.y),
      };
    },
    curvature:
      (Math.abs(rate) / wavelength) * GRADIENT_NOISE_2_CURVATURE * (bend / total),
  };
}
