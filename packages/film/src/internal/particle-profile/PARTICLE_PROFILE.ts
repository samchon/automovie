import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/** The profile of a particle whose recipe states none: a disc with a soft rim. */
export const PARTICLE_PROFILE: readonly IAutoMovieEffectRecipe.IParticleCover[] = [
  { radius: 0.28, cover: 1 },
  { radius: 0.5, cover: 0 },
];
