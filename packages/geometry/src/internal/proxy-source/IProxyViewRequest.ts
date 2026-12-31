import type { IAutoMovieVector3 } from "@automovie/interface";

/** View, pass, lighting, projection, roll, and invalidation inputs for certifying a baked image proxy (#8764). */
export interface IProxyViewRequest {
  readonly pass:
    | "beauty"
    | "shadow"
    | "probe"
    | "reflection"
    | "mask"
    | "flow"
    | "collision"
    | "exchange";
  /** Projection used when the proxy image was baked; must match `projection`. */
  readonly bakedProjection: "perspective" | "orthographic";
  readonly projection: "perspective" | "orthographic" | "panorama";
  /** Strictly positive horizontal focal scale in pixels. */
  readonly focalLengthX: number;
  /** Strictly positive vertical focal scale in pixels. */
  readonly focalLengthY: number;
  /** Positive lower bound on camera-space depth at bake time (required for perspective). */
  readonly bakedDepth?: number;
  /** Positive lower bound on camera-space depth at query time (required for perspective). */
  readonly minDepth?: number;
  /** View direction from object center toward camera when the proxy was baked. */
  readonly bakedDirection: IAutoMovieVector3;
  /** Camera up vector when the proxy was baked (required to bound camera roll). */
  readonly bakedUp: IAutoMovieVector3;
  /** Current query view direction from object center toward camera. */
  readonly viewDirection: IAutoMovieVector3;
  /** Current query camera up vector (required to bound camera roll). */
  readonly viewUp: IAutoMovieVector3;
  /** Source invalidation digest recorded when the proxy was baked. */
  readonly bakedSourceDigest: string;
  /** Lighting state digest recorded when the proxy was baked. */
  readonly bakedLightingDigest: string;
  /** Current lighting state digest. */
  readonly lightingDigest: string;
  /** Maximum inclusive 3D camera orientation deviation (direction + roll) in degrees (defaults to canonical 0.5 deg). */
  readonly maxAngleDegrees?: number;
  /** Maximum inclusive parallax error in pixels (angular + on-axis magnification + roll). */
  readonly maxParallaxPixels: number;
  /** True when alpha edge coverage or depth compositing is uncertain. */
  readonly alphaUncertain?: boolean;
  /** True when temporal continuity across adjacent samples/cuts is broken. */
  readonly temporalDiscontinuity?: boolean;
  /** True when exact geometry is required (picking, contact, diagnostics, unsupported). */
  readonly requireExact?: boolean;
}
