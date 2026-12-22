/**
 * Result of certified object-space shell-point keyframe stripping.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/impl/keyframe_stripping.h:40-130`.
 */
export interface IShellKeyframeStripResult {
  /** Retained original sample indices in strictly ascending order. */
  readonly keptIndices: number[];

  /**
   * Certified worst-case object-space shell-point displacement across every
   * original sample (retained and stripped), in metres.
   */
  readonly maxErrorMetres: number;
}
