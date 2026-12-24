import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";


export interface IHumanoidSurfaceRayTools {
  /** The given place of a link at rest. A link without one throws. */
  at: (bone: string) => IAutoMovieRigidTransform;

  /** Fresh vectors for the segment's exact neutral world-axis bounds. */
  bounds: (bone: string) => IAutoMoviePhysicalShapeBounds.IResult;

  /**
   * Express the actual world point/directions relative to the current rest
   * joint.
   */
  local: (
    bone: string,
    world: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ) => IAutoMovieHumanSurfaces.IFrame;

  /**
   * Actual anatomical station from rest joints, exact collider centre or a
   * level of the body's stature on a segment.
   */
  station: (
    station: IAutoMovieHumanSurfaceRegions.IOrigin,
  ) => IAutoMovieVector3;

  /** Actual farthest collider exit point for the current ray. */
  exit: (
    bone: string,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /** Actual collider exit point and its physical outward normal. */
  surface: (
    bone: string,
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ) => IHumanoidSurfaceRayTools.ISurfacePoint;
}

/** Named shapes of `IHumanoidSurfaceRayTools`. */
export namespace IHumanoidSurfaceRayTools {
  /** Where a ray leaves the solids of a segment. */
  export interface ISurfacePoint {
    /** The place at rest, metres. */
    point: IAutoMovieVector3;

    /** The outward unit normal there. */
    normal: IAutoMovieVector3;
  }
}
