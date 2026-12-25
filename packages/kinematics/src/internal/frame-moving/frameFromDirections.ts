import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Make the frame that lies at six numbers in another one: metres, then a turn in degrees. */
export function frameFromDirections(
  six: ArrayLike<number>,
): IAutoMovieRigidTransform {
  const turn: Float64Array = new Float64Array(4);
  AutoMovieGeometryRotationVectorOperations.turnOfVector(
    AutoMovieGeometryMath.radians(six[3]!),
    AutoMovieGeometryMath.radians(six[4]!),
    AutoMovieGeometryMath.radians(six[5]!),
    turn,
    0,
  );
  return {
    position: { x: six[0]!, y: six[1]!, z: six[2]! },
    rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! },
  };
}
