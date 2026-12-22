/**
 * Per-bone object-space bounding shell radius for ACL-style rigid transform
 * error measurement.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/transform_metrics.h:76-120`.
 */
export interface IShellPointBound {
  /** Radius of the rigid object-space bounding shell around the bone origin, in metres. */
  readonly shellRadius: number;
}
