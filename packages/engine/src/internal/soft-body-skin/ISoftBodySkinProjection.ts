import type { ISoftBodySkinParticleProjection } from "./ISoftBodySkinParticleProjection";

/** Prepared free-particle constraints for one skin. */
export interface ISoftBodySkinProjection {
  /**
   * Each skinned particle's projection, in skin order.
   */
  particles: readonly {
    particle: number;
    project: ISoftBodySkinParticleProjection["project"];
  }[];

  /** Place the free particles' back stops once for all passes on this step. */
  placeBackStops(
    inverseMass: Float64Array<ArrayBufferLike>,
    target: Float64Array<ArrayBufferLike>,
    normal: Float64Array<ArrayBufferLike>,
  ): void;

  /**
   * Project every free skinned particle, in skin order.
   */
  project(
    predicted: Float64Array<ArrayBufferLike>,
    inverseMass: Float64Array<ArrayBufferLike>,
    target: Float64Array<ArrayBufferLike>,
  ): void;
}
