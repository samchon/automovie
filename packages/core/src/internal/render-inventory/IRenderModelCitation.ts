import type { IAutoMovieModel } from "@automovie/interface";

/** One drawn model with the tier every one of its citations agrees on. */
export interface IRenderModelCitation {
  /** The cited model. */
  model: IAutoMovieModel;

  /**
   * The level-of-detail tier all citations share, or null for a direct
   * placement or for citations that disagree.
   */
  tier: "hero" | "near" | "far" | null;
}
