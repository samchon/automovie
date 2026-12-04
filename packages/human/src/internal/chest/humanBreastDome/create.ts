import type { IAutoMovieHumanBreastDome, IAutoMovieHumanBreastFootprint, IAutoMovieHumanTrunkFeature } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";

export function create(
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
      AutoMovieHumanTrunkFeatureProfile.dome(f.rho(u, v), aspect),
    reach: { u: [-f.half, f.half], v: [-f.lower, f.upper] },
    apex: [0, 0],
  };
}
