import {
  type IAutoMoviePhysicalShapeBounds,
  type IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanoidSurfaceProfile } from "../../internal/humanoid-surfaces/IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayExit } from "../../internal/humanoid-surfaces/IHumanoidSurfaceRayExit";
import type { IHumanoidSurfaceRayNormal } from "../../internal/humanoid-surfaces/IHumanoidSurfaceRayNormal";
import type { IHumanoidSurfaceRayTools } from "../../internal/humanoid-surfaces/IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceSegmentReading } from "../../internal/humanoid-surfaces/IHumanoidSurfaceSegmentReading";
import type { IHumanoidSurfaceShapeReading } from "../../internal/humanoid-surfaces/IHumanoidSurfaceShapeReading";
import { prepareHumanoidSurfaceRayTools } from "../../internal/humanoid-surfaces/prepareHumanoidSurfaceRayTools";

/**
 * The rest-pose readers a humanoid's surfaces are resolved with
 * (`resolveHumanoidSurfaces`): its bones, segments, collider bounds,
 * bone-local frames, stations, and the exits of rays from them through the
 * colliders with the colliders' outward normal there.
 */
export namespace AutoMovieHumanSurfaceRays {
  /**
   * Prepare rest-pose readers for one unchanged body's surface resolution: bones,
   * segments, bounds, bone-local frames, stations and actual ray exits. Release
   * this bundle after the resolution, and create another after any rig/profile
   * edit. Returned bounds own their vectors independently.
   *
   * @param rest Place of each link in the T-pose, in the world of the solids.
   */
  export function prepareTools(
    rest: ReadonlyMap<string, IAutoMovieRigidTransform>,
    profile: IHumanoidSurfaceProfile,
    neutral?: readonly IAutoMoviePhysicalShapeBounds.IResult[],
  ): ITools {
    return prepareHumanoidSurfaceRayTools(rest, profile, neutral);
  }

  /**
   * The distance along a ray from inside a rest collider to its surface.
   *
   * @param origin The ray's origin, world metres.
   * @param direction The ray's unit direction, world.
   * @returns The exit distance, metres.
   */
  export type IExit = IHumanoidSurfaceRayExit;

  /**
   * The collider's outward surface normal at a surface point.
   *
   * @param point The surface point, world metres.
   * @param fallback The normal to return where the surface has none.
   * @returns The unit normal, world.
   */
  export type INormal = IHumanoidSurfaceRayNormal;

  /**
   * A rest collider shares fixed exit/normal metadata, never a ray or surface
   * answer.
   */
  export type IShapeReading = IHumanoidSurfaceShapeReading;

  /** A bone's first profile segment with its rest readings. */
  export type ISegmentReading = IHumanoidSurfaceSegmentReading;

  /** The six actual rest observations consumed by anatomical surface owners. */
  export type ITools = IHumanoidSurfaceRayTools;

  /** A segment's neutral world-axis bounds, metres. */
  export type IBounds = IAutoMoviePhysicalShapeBounds.IResult;
}
