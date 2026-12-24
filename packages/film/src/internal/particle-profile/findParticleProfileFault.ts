import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/** What makes a profile unreadable, or null for one that draws. */
export function findParticleProfileFault(
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[],
): string | null {
  if (profile.length === 0) return "The profile of a particle has no step.";
  for (const [index, { radius, cover }] of profile.entries()) {
    if (!(radius >= 0 && radius <= 0.5))
      return `Step ${index} of the profile lies at ${radius}, outside zero through 0.5.`;
    if (!(cover >= 0 && cover <= 1))
      return `Step ${index} of the profile covers ${cover}, outside zero through one.`;
    if (index > 0 && radius <= profile[index - 1]!.radius)
      return `Step ${index} of the profile lies at ${radius}, not beyond the step before it.`;
  }
  return null;
}
