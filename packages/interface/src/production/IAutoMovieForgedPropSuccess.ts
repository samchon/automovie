import type { IAutoMoviePropSpec } from "../harness/IAutoMoviePropSpec";

/**
 * The prop passed the model contract (id equals node, origin and imported
 * closure coherent, no skeleton, `validateModel` clean) and, when present,
 * the articulation contract.
 */
export interface IAutoMovieForgedPropSuccess {
  /** Discriminator. */
  success: true;

  /**
   * The accepted spec, the same object the caller passed, for the staging
   * join.
   */
  prop: IAutoMoviePropSpec;
}
