import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovedFrame } from "./IMovedFrame";

/**
 * A frame that is fixed to a moved one.
 *
 * @param point Its place in the axes of the moved frame, metres.
 * @param rotation Its attitude in them.
 */
export function offsetMoved(
  { at, columns, drifts }: IMovedFrame,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IMovedFrame {
  const { rotateVector, multiply, normalize } = AutoMovieGeometryQuaternion;
  const arm: IAutoMovieVector3 = rotateVector(at.rotation, point);
  const count: number = columns.length / 6;
  const moved: Float64Array = columns.slice();
  for (let column: number = 0; column < count; ++column) {
    const [a, b, c] = [
      columns[3 * count + column]!,
      columns[4 * count + column]!,
      columns[5 * count + column]!,
    ];
    moved[column] = moved[column]! + b * arm.z - c * arm.y;
    moved[count + column] = moved[count + column]! + c * arm.x - a * arm.z;
    moved[2 * count +
      column] =
      moved[2 * count +
      column]! + a * arm.y - b * arm.x;
  }
  return {
    at: {
      position: AutoMovieGeometryVector3.add(at.position, arm),
      rotation: normalize(multiply(at.rotation, rotation)),
    },
    columns: moved,
    drifts,
  };
}
