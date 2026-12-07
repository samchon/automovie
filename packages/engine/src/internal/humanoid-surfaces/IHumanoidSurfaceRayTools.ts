import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaceRays,
  IAutoMovieHumanoidSurfaceRegions,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanoidSurfaceRayBounds } from "./IHumanoidSurfaceRayBounds";

export interface IHumanoidSurfaceRayTools {
  /** Current reader-owned resolved rest bone; missing bones throw. */
  at: (bone: AutoMovieHumanoidBone) => IAutoMovieResolvedBone;

  /** Fresh vectors for the segment's exact neutral world-axis bounds. */
  bounds: (bone: AutoMovieHumanoidBone) => IHumanoidSurfaceRayBounds;

  /**
   * Express the actual world point/directions relative to the current rest
   * joint.
   */
  local: (
    bone: AutoMovieHumanoidBone,
    world: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ) => IAutoMovieHumanoidSurfaces.IFrame;

  /**
   * Actual anatomical station from rest joints, exact collider centre or a
   * level of the body's stature on a segment.
   */
  station: (
    station: IAutoMovieHumanoidSurfaceRegions.IOrigin,
  ) => IAutoMovieVector3;

  /** Actual farthest collider exit point for the current ray. */
  exit: (
    bone: AutoMovieHumanoidBone,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /** Actual collider exit point and its physical outward normal. */
  surface: (
    bone: AutoMovieHumanoidBone,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => IAutoMovieHumanoidSurfaceRays.ISurfacePoint;
}
