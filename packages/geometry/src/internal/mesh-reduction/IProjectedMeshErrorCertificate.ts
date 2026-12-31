/** Result of certifying projected pixel error against a geometric reduction certificate. */
export interface IProjectedMeshErrorCertificate {
  readonly certified: boolean;
  readonly reason:
    | "certified"
    | "exact_required"
    | "geometry_uncertified"
    | "silhouette_change"
    | "shading_limit"
    | "no_depth_bound"
    | "invalid_view"
    | "pixel_error_exceeded";
  readonly pixelError: number;
  readonly pixelErrorX: number;
  readonly pixelErrorY: number;
}
