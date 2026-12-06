import { IAutoMovieSoundPropagationProfile } from "@automovie/interface";

/*
 * Defensively retain the exact selected propagation profile in the plan.
 */
export function clonePropagationProfile(
  profile: IAutoMovieSoundPropagationProfile,
): IAutoMovieSoundPropagationProfile {
  return {
    ...profile,
    distanceGain: { ...profile.distanceGain },
    spectral: { ...profile.spectral },
    assumptions: [...profile.assumptions],
  };
}
