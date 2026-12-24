import type { IAutoMovieCompiledFormationLod } from "../formation/IAutoMovieCompiledFormationLod";

/**
 * One engine-compiled reusable prototype in a general instance set. Weight
 * participates in seeded per-slot selection; projectionRadius is the
 * unscaled reach of its model, stated or measured in the rest pose.
 */
export interface IAutoMovieCompiledInstancePrototype {
  /** Stable source prototype id. */
  id: string;

  /** Model group id the source prototype names. */
  model: string;

  /**
   * Positive deterministic selection weight.
   *
   * @exclusiveMinimum 0
   */
  weight: number;

  /** Ordered automatic LOD representations for this prototype. */
  lod: IAutoMovieCompiledFormationLod[];

  /**
   * Root-centred radius in metres before slot scaling: the largest over the
   * prototype's levels, stated by the caller or measured on the rest pose.
   */
  projectionRadius: number;
}
