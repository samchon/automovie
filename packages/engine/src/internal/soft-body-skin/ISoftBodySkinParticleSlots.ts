import type { ISoftBodySkinWeightSlot } from "./ISoftBodySkinWeightSlot";

/** A skinned particle's target slot and its weights' offset slots. */
export interface ISoftBodySkinParticleSlots {
  at: number;
  weights: ISoftBodySkinWeightSlot[];
}
