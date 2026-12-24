import { PARTICLE_PROFILE } from "../internal/particle-profile/PARTICLE_PROFILE";
import { findParticleProfileFault } from "../internal/particle-profile/findParticleProfileFault";
import { measureParticleCover } from "../internal/particle-profile/measureParticleCover";
import { prepareParticlePlacement } from "../internal/particle-profile/prepareParticlePlacement";

/** The shape and the stand of an effect's particle, one law for the picture and its measurement. */
export namespace AutoMovieFilmParticleProfile {
  export const DEFAULT = PARTICLE_PROFILE;
  export const fault = findParticleProfileFault;
  export const cover = measureParticleCover;
  export const preparePlacement = prepareParticlePlacement;
}
