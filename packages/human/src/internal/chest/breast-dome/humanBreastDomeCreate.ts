import type {
  IAutoMovieHumanBreastDome,
  IAutoMovieHumanBreastFootprint,
  IAutoMovieHumanTrunkFeature,
} from "@automovie/interface";

import { humanTrunkFeatureProfileDome } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileDome";

/**
 * The dome as a feature.
 *
 * @param input The frame, footprint and projection.
 * @returns The breast as a height field.
 */
export function humanBreastDomeCreate(
  input: IAutoMovieHumanBreastDome.IInput,
): IAutoMovieHumanTrunkFeature {
  const f: IAutoMovieHumanBreastFootprint.IFootprint = input.footprint;

  // The dome's apex is the spherical cap's on the footprint's mean base
  // radius, the geometric mean of its lateral and vertical half extents.
  const base: number = Math.sqrt((f.half * (f.lower + f.upper)) / 2);
  const aspect: number = base > 0 ? input.projection / base : 0;

  return {
    frame: input.frame,
    height: (u: number, v: number): number =>
      input.projection *
      humanTrunkFeatureProfileDome(f.rho(u, v), aspect),
    reach: { u: [-f.half, f.half], v: [-f.lower, f.upper] },
    apex: [0, 0],
  };
}
