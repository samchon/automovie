import type { ISoftBodySkinBlendWeight } from "./ISoftBodySkinBlendWeight";

/** A skinned particle's target slot and its bound blend. */
export interface ISoftBodySkinBoundParticle {
  at: number;
  blend: ISoftBodySkinBlendWeight[];
}
