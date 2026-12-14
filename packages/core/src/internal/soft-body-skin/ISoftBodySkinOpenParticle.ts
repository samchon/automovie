import type { ISoftBodySkinParticleProjection } from "./ISoftBodySkinParticleProjection";

/** A skinned particle with its opened projection. */
export interface ISoftBodySkinOpenParticle extends ISoftBodySkinParticleProjection {
  particle: number;
}
