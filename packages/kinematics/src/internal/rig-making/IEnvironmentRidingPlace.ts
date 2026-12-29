import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * One child place riding a moving part or port inside an environment rig.
 *
 * Compatible with `IAutoMovieGeometryPartSpaceCompiled.IRidingPlace` plus an optional
 * resolved rest `worldFrame` when the carrying part sits away from its parent origin.
 */
export interface IEnvironmentRidingPlace {
  /** Full scoped path of the riding child space. */
  readonly path: readonly [string, ...string[]];

  /** Parent riding child space path, or `null` when riding directly in the root frame. */
  readonly parentPath: readonly [string, ...string[]] | null;

  /** Child space rest frame relative to the carrying part or port frame. */
  readonly restOffset: IAutoMovieRigidTransform;

  /**
   * Optional rest world frame of the carrying part or port that {@link restOffset} is relative to.
   * Used when {@link worldFrame} is absent and the carrying port sits away from its parent origin.
   */
  readonly carrierWorldFrame?: IAutoMovieRigidTransform;

  /** Optional resolved rest transform of this riding child space in world coordinates. */
  readonly worldFrame?: IAutoMovieRigidTransform;
}
