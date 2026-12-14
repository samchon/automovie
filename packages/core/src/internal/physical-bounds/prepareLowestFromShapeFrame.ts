import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { rotateVectorY as rotateVectorYQuaternion } from "../rotation/quaternion/rotateVectorY";

/**
 * Prepare a reader of a shape's lowest world Y from its composed centre Y and
 * unit rotation.
 *
 * Computes the Y-row of the 3x3 rotation matrix once per read and scans flat
 * packed hull coordinates, following JoltPhysics `RotatedTranslatedShape`
 * world-space support projection (7f019b736a, MIT).
 */
export function prepareLowestFromShapeFrame(
  shape: Exclude<IAutoMoviePhysicalShape, { kind: "sphere" }>,
): (
  centerY: number,
  rotation: IAutoMovieRigidTransform["rotation"],
) => number {
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (centerY, rotation) => {
      const qx: number = rotation.x;
      const qz: number = rotation.z;
      const axisY: number = 1 - 2 * (qx * qx + qz * qz);
      return centerY - (Math.abs(axisY) * halfLength + radius);
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (centerY, rotation) => {
      const qx: number = rotation.x;
      const qy: number = rotation.y;
      const qz: number = rotation.z;
      const qw: number = rotation.w;
      const r10: number = 2 * (qx * qy + qw * qz);
      const r11: number = 1 - 2 * (qx * qx + qz * qz);
      const r12: number = 2 * (qy * qz - qw * qx);
      return (
        centerY -
        (Math.abs(r10) * half.x +
          Math.abs(r11) * half.y +
          Math.abs(r12) * half.z)
      );
    };
  }
  if (shape.kind === "hull") {
    const prepacked: Float64Array | undefined = (
      shape.hull as
        | (NonNullable<typeof shape.hull> & {
            readonly [PHYSICAL_HULL_COORDS]?: Float64Array;
          })
        | undefined
    )?.[PHYSICAL_HULL_COORDS];
    if (prepacked !== undefined && prepacked.length > 0) {
      const coordLength: number = prepacked.length;
      return (centerY, rotation) => {
        const qx: number = rotation.x;
        const qy: number = rotation.y;
        const qz: number = rotation.z;
        const qw: number = rotation.w;
        const r10: number = 2 * (qx * qy + qw * qz);
        const r11: number = 1 - 2 * (qx * qx + qz * qz);
        const r12: number = 2 * (qy * qz - qw * qx);
        let minimum: number = Infinity;
        for (let o: number = 0; o < coordLength; o += 3) {
          const y: number =
            r10 * prepacked[o]! +
            r11 * prepacked[o + 1]! +
            r12 * prepacked[o + 2]!;
          if (y < minimum) minimum = y;
        }
        return centerY + minimum;
      };
    }
    const source: readonly IAutoMovieVector3[] =
      shape.hull !== undefined && shape.hull.vertices.length > 0
        ? shape.hull.vertices
        : shape.points;
    const count: number = source.length;
    const coords: Float64Array = new Float64Array(count * 3);
    let safe: boolean = true;
    for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
      const p: IAutoMovieVector3 = source[i]!;
      const px: number = p.x;
      const py: number = p.y;
      const pz: number = p.z;
      coords[o] = px;
      coords[o + 1] = py;
      coords[o + 2] = pz;
      if (
        Math.abs(px) >= 1e150 ||
        Math.abs(py) >= 1e150 ||
        Math.abs(pz) >= 1e150
      )
        safe = false;
    }
    if (!safe) {
      return (centerY, rotation) => {
        let minimum: number = Infinity;
        for (let i: number = 0; i < count; ++i) {
          const y: number = rotateVectorYQuaternion(rotation, source[i]!);
          if (y < minimum) minimum = y;
        }
        return centerY + minimum;
      };
    }
    const coordLength: number = count * 3;
    return (centerY, rotation) => {
      const qx: number = rotation.x;
      const qy: number = rotation.y;
      const qz: number = rotation.z;
      const qw: number = rotation.w;
      const r10: number = 2 * (qx * qy + qw * qz);
      const r11: number = 1 - 2 * (qx * qx + qz * qz);
      const r12: number = 2 * (qy * qz - qw * qx);
      let minimum: number = Infinity;
      for (let o: number = 0; o < coordLength; o += 3) {
        const y: number =
          r10 * coords[o]! + r11 * coords[o + 1]! + r12 * coords[o + 2]!;
        if (y < minimum) minimum = y;
      }
      return centerY + minimum;
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
