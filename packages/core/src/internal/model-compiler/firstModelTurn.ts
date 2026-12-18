import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { solveCirclePlane } from "../rotation/rotationOperations/solveCirclePlane";
import { UP } from "../vectors/vector3/UP";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";

/**
 * The first turn that brings a point onto a plane: the lesser answer of
 * {@link solveCirclePlane} on the way round, or the smaller one in either
 * direction.
 *
 * @param centre A point of the axis.
 * @param axis The unit axis.
 * @param point The point before the turn.
 * @param plane The plane through this frame, square to its `+Y`.
 * @param shortest Whether the turn may run backward.
 * @returns Radians in [0, 2 pi), or in (-pi, pi] when it may run backward, or
 *   `null` where no turn reaches the plane.
 */
export function firstModelTurn(
  centre: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  point: IAutoMovieVector3,
  plane: IAutoMovieRigidTransform,
  shortest: boolean = false,
): number | null {
  const normal: IAutoMovieVector3 = rotateVector(plane.rotation, UP);
  let least: number | null = null;
  for (const turn of solveCirclePlane(
    normal,
    subtract(point, centre),
    axis,
    dot(normal, subtract(plane.position, centre)),
  )) {
    const way: number = !shortest && turn < 0 ? turn + 2 * Math.PI : turn;
    if (least === null || Math.abs(way) < Math.abs(least)) least = way;
  }
  return least;
}
