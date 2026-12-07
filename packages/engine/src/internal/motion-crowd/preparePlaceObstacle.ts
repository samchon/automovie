import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEdge as ISteerAutoMovieCrowdGeometryEdge } from "../crowd-motion/steer-auto-movie-crowd-geometry/IEdge";
import type { IObstacle as ISteerAutoMovieCrowdGeometryObstacle } from "../crowd-motion/steer-auto-movie-crowd-geometry/IObstacle";
import { edgesOf as steerAutoMovieCrowdGeometryEdgesOf } from "../crowd-motion/steer-auto-movie-crowd-geometry/edgesOf";
import { prepareObstacle as steerAutoMovieCrowdGeometryPrepareObstacle } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareObstacle";
import { preparePolygon as steerAutoMovieCrowdGeometryPreparePolygon } from "../crowd-motion/steer-auto-movie-crowd-geometry/preparePolygon";
import { prepareSignedDistance } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareSignedDistance";
import type { IPlaced } from "./IPlaced";

/**
 * Prepare the placement of an obstacle at one evaluation under a horizon and step.
 *
 * A still placement has zero speed. A moving one defers its velocity
 * obstacle and binds its speed once, on the first walker that reads it.
 */
export function preparePlaceObstacle(
  horizon: number,
  step: number,
): (
  corners: readonly IAutoMovieVector3[],
  velocity: IAutoMovieVector3 | undefined,
) => IPlaced {
  const prepareObstacle: (
    corners: readonly IAutoMovieVector3[],
  ) => ISteerAutoMovieCrowdGeometryObstacle =
    steerAutoMovieCrowdGeometryPrepareObstacle(horizon, step);
  return (
    corners: readonly IAutoMovieVector3[],
    velocity: IAutoMovieVector3 | undefined,
  ): IPlaced => {
    const edges: readonly ISteerAutoMovieCrowdGeometryEdge[] =
      steerAutoMovieCrowdGeometryEdgesOf(corners);
    const distance: IPlaced["distance"] = prepareSignedDistance(edges);
    const polygon: IPlaced["polygon"] =
      steerAutoMovieCrowdGeometryPreparePolygon(edges);
    if (velocity === undefined)
      return {
        velocity: { x: 0, y: 0, z: 0 },
        speed: 0,
        distance,
        polygon,
        line: prepareObstacle(corners),
      };
    // Only moving placements own their corners beyond this call.
    let line: ISteerAutoMovieCrowdGeometryObstacle | undefined;
    let speed: number | undefined;
    return {
      velocity,
      distance,
      polygon,
      get speed(): number {
        return (speed ??= Math.hypot(velocity.x, velocity.z));
      },
      get line(): ISteerAutoMovieCrowdGeometryObstacle {
        return (line ??= prepareObstacle(corners));
      },
    };
  };
}
