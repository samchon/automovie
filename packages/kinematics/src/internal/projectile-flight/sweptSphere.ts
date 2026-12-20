import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieVector3 as Vector,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

// Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:115-128,
// test/multibody_plant_free_body_test.cc:92-117. X and Z are linear. Only
// the Y coordinate can have an interior extremum, at zero vertical speed.
export function sweptSphere({ origin, velocity, radius, scope }: Launch, arc: Flight): IAutoMovieWorldBounds | null {
  const last: Vector = arc.at(scope.end).position;
  const up: number = Math.min(Math.max(0, velocity.y / Gravity.STANDARD), scope.end - scope.start);
  const bound: IAutoMovieWorldBounds = {
    min: {
      x: Math.min(origin.x, last.x) - radius,
      y: Math.min(origin.y, last.y) - radius,
      z: Math.min(origin.z, last.z) - radius,
    },
    max: {
      x: Math.max(origin.x, last.x) + radius,
      y: Math.max(origin.y, last.y, origin.y + up * (velocity.y - Gravity.STANDARD * up / 2)) + radius,
      z: Math.max(origin.z, last.z) + radius,
    },
  };
  for (const axis of ["x", "y", "z"] as const)
    if (!(bound.min[axis] >= -Number.MAX_VALUE && bound.max[axis] <= Number.MAX_VALUE &&
        bound.min[axis] < bound.max[axis])) return null;
  return bound;
}
