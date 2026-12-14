import type { ISoftBodySkinParticleProjection } from "./ISoftBodySkinParticleProjection";

/** A skinned particle and the opener of its independent projection. */
export interface ISoftBodySkinParticleOpener {
  particle: number;
  open(): ISoftBodySkinParticleProjection;
}
