import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";
import type { IAutoMovieSoftBodyResolvedAnchor } from "./IAutoMovieSoftBodyResolvedAnchor";
import type { IAutoMovieSoftBodyResolvedCapsule } from "./IAutoMovieSoftBodyResolvedCapsule";

/**
 * Complete resolved boundary supplied to prepareSimulateSoftBodyWithBoundaries at one
 * absolute step.
 */
export interface IAutoMovieSoftBodyBoundarySample {
  /** Absolute solver step. */
  step: number;
  /** Resolved hard anchors for this step. */
  anchors: readonly IAutoMovieSoftBodyResolvedAnchor[];

  /**
   * Disjoint pairs held together for this integration step, beginning at
   * step one. Omitting a previous pair releases it with its current velocity.
   * A width limits the separation in metres before the first projection.
   */
  joins?: readonly {
    readonly left: number;
    readonly right: number;
    readonly width?: number;
  }[];

  /**
   * Authored moving anchors left free at this step, by particle: a corner a
   * hand has let go of, which falls with its mass until a later sample holds it
   * again. Each authored moving anchor is in `anchors` or here, never both;
   * none released when absent.
   */
  released?: readonly number[];
  /** Resolved body capsules for this step. */
  capsules: readonly IAutoMovieSoftBodyResolvedCapsule[];

  /**
   * The skin actor's resolved bones at this step, holding every bone the
   * domain's skin weights name; the sample at step 0 is the bind. Required when
   * the domain declares a skin, ignored otherwise.
   */
  bones?: readonly IAutoMovieResolvedBone[];
}
