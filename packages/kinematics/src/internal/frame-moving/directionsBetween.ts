import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { relativeTo } from "./relativeTo";

/**
 * Read the six numbers between two frames: the place of the second one in the axes of the
 * first, metres, then their turn as one vector, degrees.
 */
export function directionsBetween(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): Float64Array {
  const { position, rotation }: IAutoMovieRigidTransform = relativeTo(a, b);
  const six: Float64Array = Float64Array.of(
    position.x,
    position.y,
    position.z,
    0,
    0,
    0,
  );
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
    six,
    3,
  );
  for (let turn: number = 3; turn < 6; ++turn)
    six[turn] = AutoMovieGeometryMath.degrees(six[turn]!);
  return six;
}
