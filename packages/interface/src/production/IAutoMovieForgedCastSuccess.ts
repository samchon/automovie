import type { IAutoMovieModel } from "../model/IAutoMovieModel";

/**
 * Every `modelRef: null` cast member has exactly one rig, no rig names an
 * imported or unknown member, each model's id equals its cast node, its
 * origin is `"generated"`, it has a skeleton, and it passed `validateModel`.
 */
export interface IAutoMovieForgedCastSuccess {
  /** Discriminator. */
  success: true;

  /**
   * Validated stand-in models keyed by cast node id. Each value is the forge
   * plan's own model object, not a copy.
   */
  models: Record<string, IAutoMovieModel>;
}
