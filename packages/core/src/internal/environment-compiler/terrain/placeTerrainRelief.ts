import type {
  IAutoMovieEnvironmentRelief,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deriveSeed } from "../../counter-random/deriveSeed";

/** The ground before any grading, as a world height rule. */
export function placeTerrainRelief(
  relief: IAutoMovieEnvironmentRelief,
  origin: IAutoMovieVector3,
  seed: string,
): IAutoMovieHeightRule.IGraded["relief"] {
  const height: number = origin.y + (relief.height ?? 0);
  if (relief.type === "noise")
    return {
      kind: "noise",
      seed: deriveSeed(seed, "relief"),
      originX: origin.x,
      originZ: origin.z,
      mean: height,
      amplitude: relief.amplitude,
      wavelength: relief.wavelength,
      octaves: relief.octaves,
      roughness: relief.roughness,
    };
  const slopeX: number = relief.risePerX ?? 0;
  const slopeZ: number = relief.risePerZ ?? 0;
  return {
    kind: "plane",
    originHeight: height - slopeX * origin.x - slopeZ * origin.z,
    slopeX,
    slopeZ,
  };
}
