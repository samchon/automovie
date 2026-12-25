import type {
  IAutoMovieConstraintError,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { settleSolids } from "../internal/solid-rest/settleSolids";

/**
 * How a rigid thing lies on level ground when nobody holds it.
 *
 * It stands on the hull that its solids have in common, however many parts it has, and tips from support
 * to support until its centre of mass is above what it touches. So a pole with a head, a chair that has
 * fallen over and a bottle on its side are one case. Only the last attitude is found: how it falls there
 * is motion.
 */
export namespace AutoMovieGeometryRest {
  /** A thing before it lies, in the axes of its model. */
  export interface IProps {
    /**
     * Every solid of the thing, such as all those of the product `solids` of a model.
     * Hollows between them never touch the ground.
     */
    readonly solids: readonly IAutoMoviePhysicalShape[];

    /** Such as that of the product `properties` of a model, metres. */
    readonly centerOfMass: IAutoMovieVector3;

    /** Attitude in which it first meets the ground, whose up is `+Y`. Absent, that of the model. */
    readonly rotation?: IAutoMovieQuaternion;
  }

  /** A thing that lies still. */
  export interface IRest {
    /**
     * From the model to a ground at height 0. The centre of mass goes straight down, as it does where
     * nothing pushes along the ground, so it is above the same place as at the start.
     */
    readonly pose: IAutoMovieRigidTransform;

    /**
     * Corners of the convex outline in which it touches the ground, metres. One corner for a ball and two
     * for a rod.
     */
    readonly contacts: readonly IAutoMovieVector3[];
  }

  /**
   * Find the first attitude in which the thing stays, from the one in which it meets the ground.
   *
   * A thing that starts balanced on an edge or on a tip falls to one side, and a warning says that the other
   * is as good. The value is null only without any solid or with a number that is not finite.
   */
  export function settle(
    props: IProps,
  ): IAutoMovieResult<IRest, IAutoMovieConstraintError, null> {
    return settleSolids(props);
  }
}
