import type { AutoMovieSkinJoint } from "@automovie/interface";

/**
 * Precomputed canonical right-side skin weight kernel shared by single-point
 * evaluation (`prepareHumanSkinWeightEvaluator`) and batch skin preparation
 * (`prepareHumanSkin`).
 */
export interface IHumanSkinWeightKernel {
  /** The canonical `+Z` joint names in fixed slot order. */
  readonly canonicalJoints: readonly AutoMovieSkinJoint[];

  /** Pre-classify one surface owner name into an integer kind and mirror flag. */
  classifyOwner(owner: string): number;

  /**
   * Evaluate one vertex's weights into caller-owned palette-indexed scratch
   * buffers with zero heap allocations, returning the number of touched slots.
   */
  evaluateIntoSlots(
    ownerCode: number,
    px: number,
    py: number,
    pz: number,
    directSlot: Int32Array,
    reflectedSlot: Int32Array,
    outAccum: Float64Array,
    outUsed: Int32Array,
  ): number;
}
