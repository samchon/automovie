import type {
  IAutoMovieQuaternion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What a two-region placement fixes before the regions are measured. */
export interface IPairGate {
  /** Unit rays through the two picture points in the camera's frame. */
  readonly rays: readonly [IAutoMovieVector3, IAutoMovieVector3];
  /** Requested picture coordinates before forming the near-plane rays. */
  readonly picture?: {
    readonly near: number;
    readonly points: readonly [Readonly<IAutoMovieVector2>, Readonly<IAutoMovieVector2>];
  };
  /** Angle between the rays in radians. */
  readonly angle: number;
  readonly theta: number;
  readonly phi: number;
  readonly up: IAutoMovieVector3;
  /** Precomputed side sign from `cross(rays[0], rays[1]).y > 0 ? -1 : 1`. */
  readonly sideSign?: 1 | -1;
  /** Precomputed `cos(phi)` and `sin(phi)`. */
  readonly cosPhi?: number;
  readonly sinPhi?: number;
  /** Precomputed `cos(pi - angle - theta / 2)` and `sin(pi - angle - theta / 2)`. */
  readonly cosInner?: number;
  readonly sinInner?: number;
  /** Precomputed `sin(theta / 2) / sin(angle)`. */
  readonly radiusRatio?: number;
  /** Precomputed inverse of the camera-frame basis quaternion of `rays`. */
  readonly inverseRayFrame?: IAutoMovieQuaternion;
}
