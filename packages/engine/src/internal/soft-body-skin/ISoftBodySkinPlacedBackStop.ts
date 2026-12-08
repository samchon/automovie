import type { ISoftBodySkinParticleProjection } from "./ISoftBodySkinParticleProjection";

/** A skinned particle whose back stop is enabled. */
export interface ISoftBodySkinPlacedBackStop {
  particle: number;
  placeBackStop: NonNullable<ISoftBodySkinParticleProjection["placeBackStop"]>;
}
