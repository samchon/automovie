import type { IAutoMovieResolvedPose } from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { ITimed } from "../leg-solving/ITimed";
import { SETTLED } from "../pose-solve/SETTLED";

/**
 * Whether a body moves otherwise than in the solve that found its pose.
 *
 * A place on which steps settle counts as the same one, and so does a speed that is off by as much in a second.
 */
export function isMovedAnew(
  { bodies, staging: { tolerance } }: ITimed["staging"],
  target: IAutoMovieResolvedPose,
  pose: IAutoMovieResolvedPose,
  body: number,
): boolean {
  const [known, now] = [target, pose].map((of) =>
    speedsOf(of.bodies.find((one) => one.body === body)),
  ) as [
    readonly number[], readonly number[],
  ];
  const { rig } = bodies[body]!;
  return now.some((speed, index) => {
    const allowed: number = index < 3
      ? tolerance.distance
      : index < 6
        ? tolerance.angle
        : AutoMovieKinematicsCoordinateTolerance.allowance({
            rig,
            coordinate: index - 6,
            tolerance,
          });
    return Math.abs(speed - (known[index] ?? 0)) > SETTLED * allowed;
  });
}

/** All speeds of a body in one list, which is empty where they are not known. */
function speedsOf(
  body: IAutoMovieResolvedPose.IBody | undefined,
): readonly number[] {
  if (!body?.velocity || body.rates === null) return [];
  const { linear, angular } = body.velocity;
  return [
    linear.x,
    linear.y,
    linear.z,
    angular.x,
    angular.y,
    angular.z,
    ...body.rates,
  ];
}
