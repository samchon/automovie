import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IInterceptClock } from "./IInterceptClock";

// Ruckig 14c9814ff00e src/ruckig/velocity_second_step2.cpp:9-26,
// include/ruckig/profile.hpp:132-157, test/test_target.cpp:772-796.
// Set the final velocity to zero over the declared film interval. Factoring
// out the incoming rate avoids dividing a large velocity by a short give.
export function prepareGive(
  { caught, secured }: IInterceptClock,
  incoming: Frame,
  velocity: Vector,
  braking: number = secured - caught,
): ((second: number) => Vector) | null {
  const duration: number = Math.min(secured - caught, braking);
  if (duration <= 0 || caught + duration <= caught) return null;
  const distance: Vector = V.scale(velocity, duration / 2);
  for (const axis of ["x", "y", "z"] as const)
    // Detect own braking displacement arithmetic overflow or underflow to zero.
    if (Math3.overflowsBinary64(incoming.position[axis] + distance[axis]) ||
        (velocity[axis] !== 0 && distance[axis] === 0)) return null;
  return (second: number): Vector => {
    if (second >= secured || second - caught >= duration) return distance;
    const u: number = (second - caught) / duration;
    return V.scale(distance, u * (2 - u));
  };
}
