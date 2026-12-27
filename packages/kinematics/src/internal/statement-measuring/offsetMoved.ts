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
  frame: IMovedFrame,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IMovedFrame {
  const { at, columns, drifts } = frame;
  const { rotateVector, multiply, normalize } = AutoMovieGeometryQuaternion;
  const rotated = normalize(multiply(at.rotation, rotation));
  if (point.x === 0 && point.y === 0 && point.z === 0) {
    return {
      ...frame,
      at: {
        position: at.position,
        rotation: rotated,
      },
    };
  }
  const arm: IAutoMovieVector3 = rotateVector(at.rotation, point);
  const ax: number = arm.x;
  const ay: number = arm.y;
  const az: number = arm.z;
  const count: number = columns.length / 6;
  const moved: Float64Array = columns.slice();
  const r1: number = count;
  const r2: number = 2 * count;
  const r3: number = 3 * count;
  const r4: number = 4 * count;
  const r5: number = 5 * count;
  for (let column: number = 0; column < count; ++column) {
    const a: number = columns[r3 + column]!;
    const b: number = columns[r4 + column]!;
    const c: number = columns[r5 + column]!;
    if (a === 0 && b === 0 && c === 0) continue;
    moved[column] = moved[column]! + b * az - c * ay;
    moved[r1 + column] = moved[r1 + column]! + c * ax - a * az;
    moved[r2 + column] = moved[r2 + column]! + a * ay - b * ax;
  }
  return {
    at: {
      position: AutoMovieGeometryVector3.add(at.position, arm),
      rotation: rotated,
    },
    columns: moved,
    drifts,
  };
}
