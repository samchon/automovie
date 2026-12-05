/** Prepared skin limits and back stop for one independently integrated particle. */
export interface ISoftBodySkinParticleProjection {
  /** Place an enabled back stop at the current step's skin. */
  placeBackStop?: (
    target: Float64Array<ArrayBufferLike>,
    normal: Float64Array<ArrayBufferLike>,
  ) => void;

  /** Apply the distance limit, then the placed back stop. */
  project: (
    predicted: Float64Array<ArrayBufferLike>,
    target: Float64Array<ArrayBufferLike>,
  ) => void;
}
