import type { IAutoMovieVector3 } from "@automovie/interface";

/** View, pass, lighting, and invalidation inputs for certifying a baked image proxy (#8764). */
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
  readonly projection: "perspective" | "orthographic" | "panorama";
  readonly focalLengthX: number;
  readonly focalLengthY: number;
  /** Positive lower bound on camera-space depth for perspective views. */
  readonly minDepth?: number;
  /** View direction from object center toward camera when the proxy was baked. */
  readonly bakedDirection: IAutoMovieVector3;
  /** Current query view direction from object center toward camera. */
  readonly viewDirection: IAutoMovieVector3;
  /** Source invalidation digest recorded when the proxy was baked. */
  readonly bakedSourceDigest: string;
  /** Lighting state digest recorded when the proxy was baked. */
  readonly bakedLightingDigest: string;
  /** Current lighting state digest. */
  readonly lightingDigest: string;
  /** Maximum inclusive view-angle deviation in degrees (defaults to canonical 0.5 deg). */
  readonly maxAngleDegrees?: number;
  /** Maximum inclusive parallax error in pixels. */
  readonly maxParallaxPixels: number;
  /** True when alpha edge coverage or depth compositing is uncertain. */
  readonly alphaUncertain?: boolean;
  /** True when temporal continuity across adjacent samples/cuts is broken. */
  readonly temporalDiscontinuity?: boolean;
  /** True when exact geometry is required (picking, contact, diagnostics, unsupported). */
  readonly requireExact?: boolean;
}
