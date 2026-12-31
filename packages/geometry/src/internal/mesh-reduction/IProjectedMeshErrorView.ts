/** View parameters used to certify a reduced mesh's projected pixel error. */
export interface IProjectedMeshErrorView {
  readonly projection: "perspective" | "orthographic";
  /** Horizontal focal scale in pixels (f_x for perspective, pixels per unit for orthographic). */
  readonly focalLengthX: number;
  /** Vertical focal scale in pixels (f_y for perspective, pixels per unit for orthographic). */
  readonly focalLengthY: number;
  /** Positive lower bound on camera-space depth `z` (required for perspective). */
  readonly minDepth?: number;
  /** Non-negative upper bound on `|X|` in camera space (required for perspective). */
  readonly maxExtentX?: number;
  /** Non-negative upper bound on `|Y|` in camera space (required for perspective). */
  readonly maxExtentY?: number;
  /** Allowed inclusive maximum projected pixel error. */
  readonly maxPixelError: number;
  /** Optional inclusive shading normal angle bound in degrees. */
  readonly maxNormalAngleDegrees?: number;
  /** Optional non-negative additional geometric displacement from deformation/motion. */
  readonly deformationMargin?: number;
  /** Optional non-negative additional lens/distortion pixel error. */
  readonly lensErrorPixels?: number;
  /** True when silhouette ownership or visibility may change under reduction. */
  readonly silhouetteOwnershipChanged?: boolean;
  /** True for exact passes (picking, contact, collision, shadow/Exchange/unsupported). */
  readonly requireExact?: boolean;
}
