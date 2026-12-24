import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEdge } from "./IEdge";
import type { IObstacle } from "./IObstacle";
import type { IPlaced } from "./IPlaced";
import { edgesOf } from "./edgesOf";
import { prepareObstacle as steerAutoMovieCrowdGeometryPrepareObstacle } from "./prepareObstacle";
import { preparePolygon } from "./preparePolygon";
import { prepareSignedDistance } from "./prepareSignedDistance";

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
  ) => IObstacle =
    steerAutoMovieCrowdGeometryPrepareObstacle(horizon, step);
  return (
    corners: readonly IAutoMovieVector3[],
    velocity: IAutoMovieVector3 | undefined,
  ): IPlaced => {
    const edges: readonly IEdge[] =
      edgesOf(corners);
    const distance: IPlaced["distance"] = prepareSignedDistance(edges);
    const polygon: IPlaced["polygon"] =
      preparePolygon(edges);
    if (velocity === undefined)
      return {
        velocity: { x: 0, y: 0, z: 0 },
        speed: 0,
        distance,
        polygon,
        line: prepareObstacle(corners),
      };
    // Only moving placements own their corners beyond this call.
    let line: IObstacle | undefined;
    let speed: number | undefined;
    return {
      velocity,
      distance,
      polygon,
      get speed(): number {
        return (speed ??= Math.hypot(velocity.x, velocity.z));
      },
      get line(): IObstacle {
        return (line ??= prepareObstacle(corners));
      },
    };
  };
}
