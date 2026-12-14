import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { boundRotatedPhysicalBox } from "./boundRotatedPhysicalBox";
import { prepareSphereBounds } from "./prepareSphereBounds";

/**
 * Read world-axis bounds from the composed centre and rotation. After updating
 * hull extrema, the optional callback receives each fresh rotated offset in
 * vertex order and may take ownership of the vector.
 *
 * Computes the 3x3 rotation matrix once per read and scans flat packed hull
 * vertices (JoltPhysics `RotatedTranslatedShape::GetWorldSpaceBounds`,
 * 7f019b736a, MIT), allocating rotated vertex vectors only when `takeHullPoint`
 * is provided.
 */
export function preparePhysicalShapeBoundsFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  center: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  takeHullPoint?: (point: IAutoMovieVector3) => void,
) => IAutoMoviePhysicalShapeBounds.IResult {
  if (shape.kind === "sphere") return prepareSphereBounds(shape.radius);
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (center, rotation) => {
      const qx: number = rotation.x;
      const qy: number = rotation.y;
      const qz: number = rotation.z;
      const qw: number = rotation.w;
      const ex: number =
        Math.abs(2 * (qx * qy - qw * qz)) * halfLength + radius;
      const ey: number =
        Math.abs(1 - 2 * (qx * qx + qz * qz)) * halfLength + radius;
      const ez: number =
        Math.abs(2 * (qy * qz + qw * qx)) * halfLength + radius;
      const cx: number = center.x;
      const cy: number = center.y;
      const cz: number = center.z;
      return {
        min: { x: cx - ex, y: cy - ey, z: cz - ez },
        max: { x: cx + ex, y: cy + ey, z: cz + ez },
      };
    };
  }
  if (shape.kind === "hull") {
    const { points } = shape;
    const pointCount: number = points.length;
    const prepacked: Float64Array | undefined = (
      shape.hull as
        | (NonNullable<typeof shape.hull> & {
            readonly [PHYSICAL_HULL_COORDS]?: Float64Array;
          })
        | undefined
    )?.[PHYSICAL_HULL_COORDS];
    let pointCoords: Float64Array | undefined;
    let extremeCoords: Float64Array;
    let safe: boolean = true;
    if (prepacked !== undefined && prepacked.length > 0) {
      extremeCoords = prepacked;
    } else {
      pointCoords = new Float64Array(pointCount * 3);
      for (let i: number = 0, o: number = 0; i < pointCount; ++i, o += 3) {
        const p: IAutoMovieVector3 = points[i]!;
        const px: number = p.x;
        const py: number = p.y;
        const pz: number = p.z;
        pointCoords[o] = px;
        pointCoords[o + 1] = py;
        pointCoords[o + 2] = pz;
        if (
          Math.abs(px) >= 1e150 ||
          Math.abs(py) >= 1e150 ||
          Math.abs(pz) >= 1e150
        )
          safe = false;
      }
      extremeCoords = pointCoords;
      if (
        safe &&
        shape.hull !== undefined &&
        shape.hull.vertices.length > 0 &&
        shape.hull.vertices.length < pointCount
      ) {
        const vertices: readonly IAutoMovieVector3[] = shape.hull.vertices;
        const vertexCount: number = vertices.length;
        extremeCoords = new Float64Array(vertexCount * 3);
        for (let i: number = 0, o: number = 0; i < vertexCount; ++i, o += 3) {
          const p: IAutoMovieVector3 = vertices[i]!;
          extremeCoords[o] = p.x;
          extremeCoords[o + 1] = p.y;
          extremeCoords[o + 2] = p.z;
        }
      }
    }
    if (!safe) {
      return (center, rotation, takeHullPoint) => {
        let minX: number = Infinity;
        let minY: number = Infinity;
        let minZ: number = Infinity;
        let maxX: number = -Infinity;
        let maxY: number = -Infinity;
        let maxZ: number = -Infinity;
        for (let i: number = 0; i < pointCount; ++i) {
          const world: IAutoMovieVector3 = rotateVectorQuaternion(
            rotation,
            points[i]!,
          );
          if (world.x < minX) minX = world.x;
          if (world.y < minY) minY = world.y;
          if (world.z < minZ) minZ = world.z;
          if (world.x > maxX) maxX = world.x;
          if (world.y > maxY) maxY = world.y;
          if (world.z > maxZ) maxZ = world.z;
          takeHullPoint?.(world);
        }
        return {
          min: { x: center.x + minX, y: center.y + minY, z: center.z + minZ },
          max: { x: center.x + maxX, y: center.y + maxY, z: center.z + maxZ },
        };
      };
    }
    const extremeLength: number = extremeCoords.length;
    return (center, rotation, takeHullPoint) => {
      const qx: number = rotation.x;
      const qy: number = rotation.y;
      const qz: number = rotation.z;
      const qw: number = rotation.w;
      const xx: number = 2 * qx * qx;
      const yy: number = 2 * qy * qy;
      const zz: number = 2 * qz * qz;
      const xy: number = 2 * qx * qy;
      const xz: number = 2 * qx * qz;
      const yz: number = 2 * qy * qz;
      const wx: number = 2 * qw * qx;
      const wy: number = 2 * qw * qy;
      const wz: number = 2 * qw * qz;
      const m00: number = 1 - yy - zz;
      const m01: number = xy - wz;
      const m02: number = xz + wy;
      const m10: number = xy + wz;
      const m11: number = 1 - xx - zz;
      const m12: number = yz - wx;
      const m20: number = xz - wy;
      const m21: number = yz + wx;
      const m22: number = 1 - xx - yy;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      if (takeHullPoint === undefined) {
        for (let o: number = 0; o < extremeLength; o += 3) {
          const px: number = extremeCoords[o]!;
          const py: number = extremeCoords[o + 1]!;
          const pz: number = extremeCoords[o + 2]!;
          const x: number = m00 * px + m01 * py + m02 * pz;
          const y: number = m10 * px + m11 * py + m12 * pz;
          const z: number = m20 * px + m21 * py + m22 * pz;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (z < minZ) minZ = z;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (z > maxZ) maxZ = z;
        }
      } else {
        if (pointCoords === undefined) {
          pointCoords = new Float64Array(pointCount * 3);
          for (let i: number = 0, o: number = 0; i < pointCount; ++i, o += 3) {
            const p: IAutoMovieVector3 = points[i]!;
            pointCoords[o] = p.x;
            pointCoords[o + 1] = p.y;
            pointCoords[o + 2] = p.z;
          }
        }
        const pointLength: number = pointCoords.length;
        for (let o: number = 0; o < pointLength; o += 3) {
          const px: number = pointCoords[o]!;
          const py: number = pointCoords[o + 1]!;
          const pz: number = pointCoords[o + 2]!;
          const x: number = m00 * px + m01 * py + m02 * pz;
          const y: number = m10 * px + m11 * py + m12 * pz;
          const z: number = m20 * px + m21 * py + m22 * pz;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (z < minZ) minZ = z;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (z > maxZ) maxZ = z;
          takeHullPoint({ x, y, z });
        }
      }
      return {
        min: { x: center.x + minX, y: center.y + minY, z: center.z + minZ },
        max: { x: center.x + maxX, y: center.y + maxY, z: center.z + maxZ },
      };
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (center, rotation) =>
      boundRotatedPhysicalBox(center, rotation, half);
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
