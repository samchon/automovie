import type {
  IAutoMovieGeometry,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** Project the local geometry against the transposed linear part, preserving nonuniform scales. */
export function partSpan(
  geometry: IAutoMovieGeometry, frame: IAutoMovieTransform, direction: IAutoMovieVector3,
): [number, number] {
  const axis: IAutoMovieVector3 = rotateVector(
    inverse(frame.rotation),
    direction,
  );
  axis.x *= frame.scale.x;
  axis.y *= frame.scale.y;
  axis.z *= frame.scale.z;
  const origin: number = dot(frame.translation, direction);
  if (geometry.type === "mesh") {
    const { positions, indices } = geometry.mesh;
    let low: number = Infinity;
    let high: number = -Infinity;
    for (let i: number = 0; i < (indices?.length ??
      positions.length / 3); ++i) {
      const j: number = 3 * (indices?.[i] ?? i);
      const value: number = axis.x * positions[j]! +
        axis.y * positions[j +
        1]! +
        axis.z * positions[j +
        2]!;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    // Empty meshes leave +/-Infinity sentinels; large scaled coordinates can overflow.
    if (Math.abs(low) === Infinity || Math.abs(high) === Infinity)
      throw new RangeError("No finite mesh extent");
    return [origin + low, origin + high];
  }
  if (geometry.type !== "primitive")
    throw new RangeError("A patch extent requires a realized atlas");
  const shape = geometry.shape;
  let radius: number;
  switch (shape.type) {
    case "box":
    case "plane":
      radius = (Math.abs(axis.x) * shape.width + Math.abs(axis.z) * shape.depth +
        (shape.type === "box" ? Math.abs(axis.y) * shape.height : 0)) / 2;
      break;
    case "sphere":
    case "capsule":
      radius = shape.radius * hypotBinary64(axis.x, axis.y, axis.z) +
        (shape.type === "capsule" ? Math.abs(axis.y) * shape.height / 2 : 0);
      break;
    case "cone": {
      const y: number = axis.y * shape.height / 2;
      const base: number = shape.radius * hypotBinary64(axis.x, axis.z);
      return [origin + Math.min(-y, y - base), origin + Math.max(-y, y + base)];
    }
    case "cylinder":
      radius =
        shape.radius * hypotBinary64(axis.x, axis.z) + Math.abs(axis.y) * shape.height / 2;
      break;
  }
  return [origin - radius, origin + radius];
}
