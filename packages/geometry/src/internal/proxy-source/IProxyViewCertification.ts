/** Certification result deciding whether a baked image proxy may replace exact geometry for one view (#8764). */
export interface IProxyViewCertification {
  readonly certified: boolean;
  readonly reason:
    | "certified"
    | "source_ineligible"
    | "unsupported_pass"
    | "unsupported_view"
    | "projection_mismatch"
    | "source_invalidated"
    | "relighting_changed"
    | "no_depth_bound"
    | "invalid_view"
    | "angle_exceeded"
    | "parallax_exceeded"
    | "alpha_uncertain"
    | "temporal_discontinuity";
  readonly angleDegrees: number;
  readonly parallaxPixels: number;
}
