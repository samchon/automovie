import type { IAutoMovieSoundPropagationProfile } from "@automovie/interface";

/**
 * Copy the selected propagation profile for the plan.
 *
 * A later change to the caller's profile leaves the plan's unchanged.
 *
 * @param profile The selected profile.
 * @returns A copy that shares no part with the profile.
 */
export function clonePropagationProfile(
  profile: IAutoMovieSoundPropagationProfile,
): IAutoMovieSoundPropagationProfile {
  return structuredClone(profile);
}
