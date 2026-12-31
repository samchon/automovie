import type {
  IAutoMovieGeometry,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { inverse, rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";

/**
 * How far a part reaches along each of several directions, reading each vertex of its mesh once.
 *
 * Each direction is taken into the part's own frame by the transposed linear part, which
 * preserves nonuniform scales.
 */
export function partSpans(
  geometry: IAutoMovieGeometry, frame: IAutoMovieTransform, directions: readonly IAutoMovieVector3[],
): [number, number][] {
  const back = inverse(frame.rotation);
  const axes: IAutoMovieVector3[] = directions.map((direction) => {
    const axis: IAutoMovieVector3 = rotateVector(back, direction);
    axis.x *= frame.scale.x;
    axis.y *= frame.scale.y;
    axis.z *= frame.scale.z;
    return axis;
  });
  const origins: number[] = directions.map((direction) => dot(frame.translation, direction));
  if (geometry.type === "mesh") {
    const { positions, indices } = geometry.mesh;
    const lows: number[] = directions.map(() => Infinity);
    const highs: number[] = directions.map(() => -Infinity);
    const read = (vertex: number): void => {
      const x: number = positions[3 * vertex]!;
      const y: number = positions[3 * vertex + 1]!;
      const z: number = positions[3 * vertex + 2]!;
      for (let k: number = 0; k < axes.length; ++k) {
        const axis: IAutoMovieVector3 = axes[k]!;
        const value: number = axis.x * x + axis.y * y + axis.z * z;
        lows[k] = Math.min(lows[k]!, value);
        highs[k] = Math.max(highs[k]!, value);
      }
    };
    if (indices) {
      // A vertex that no face names is no part of the drawn form.
      const seen: Uint8Array = new Uint8Array(positions.length / 3);
      for (let i: number = 0; i < indices.length; ++i) {
        const vertex: number = indices[i]!;
        if (seen[vertex] === 1) continue;
        seen[vertex] = 1;
        read(vertex);
      }
    } else for (let i: number = 0; i < positions.length / 3; ++i) read(i);
    return origins.map((origin, k) => {
      const [low, high]: [number, number] = [lows[k]!, highs[k]!];
      // Empty meshes leave +/-Infinity sentinels; large scaled coordinates can overflow.
      if (Math.abs(low) === Infinity || Math.abs(high) === Infinity)
        throw new RangeError("No finite mesh extent");
      return [origin + low, origin + high];
    });
  }
  if (geometry.type !== "primitive")
    throw new RangeError("A patch extent requires a realized atlas");
  const shape = geometry.shape;
  return axes.map((axis, k) => {
    const origin: number = origins[k]!;
    let radius: number;
    switch (shape.type) {
      case "box":
      case "plane":
        radius = halfProduct(Math.abs(axis.x), shape.width) +
          halfProduct(Math.abs(axis.z), shape.depth) +
          (shape.type === "box" ? halfProduct(Math.abs(axis.y), shape.height) : 0);
        break;
      case "sphere":
      case "capsule":
        radius = shape.radius * hypotBinary64(axis.x, axis.y, axis.z) +
          (shape.type === "capsule" ? halfProduct(Math.abs(axis.y), shape.height) : 0);
        break;
      case "cone": {
        const y: number = halfProduct(axis.y, shape.height);
        const base: number = shape.radius * hypotBinary64(axis.x, axis.z);
        return [origin + Math.min(-y, y - base), origin + Math.max(-y, y + base)];
      }
      case "cylinder":
        radius =
          shape.radius * hypotBinary64(axis.x, axis.z) + halfProduct(Math.abs(axis.y), shape.height);
        break;
    }
    return [origin - radius, origin + radius];
  });
}

/** Halve the larger factor so a finite half-span survives a full-span overflow. */
function halfProduct(axis: number, length: number): number {
  return Math.abs(axis) > length ? (axis / 2) * length : axis * (length / 2);
}
