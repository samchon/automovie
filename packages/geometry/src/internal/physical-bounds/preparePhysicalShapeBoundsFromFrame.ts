import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { boundRotatedPhysicalBox } from "./boundRotatedPhysicalBox";
import { boundTurnedPoints } from "./boundTurnedPoints";
import { prepareSphereBounds } from "./prepareSphereBounds";

/**
 * Read world-axis bounds from the composed centre and rotation. After updating
 * hull extrema, the optional callback receives each fresh rotated offset in
 * vertex order and may take ownership of the vector.
 *
 * The matrix is written once per read, and packed hull vertices are scanned with it. Turned
 * vertices become vectors only where `takeHullPoint` is given.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the bounds of a turned shape in the world
 */
export function preparePhysicalShapeBoundsFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  center: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  takeHullPoint?: (point: IAutoMovieVector3) => void,
) => IAutoMoviePhysicalShapeBounds.IResult {
  const matrix: Float64Array = new Float64Array(9);
  if (shape.kind === "sphere") return prepareSphereBounds(shape.radius);
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (center, rotation) => {
      writeRotationMatrix(
        matrix,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      );
      const ex: number = Math.abs(matrix[1]!) * halfLength + radius;
      const ey: number = Math.abs(matrix[4]!) * halfLength + radius;
      const ez: number = Math.abs(matrix[7]!) * halfLength + radius;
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
    return (center, rotation, takeHullPoint) => {
      writeRotationMatrix(
        matrix,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      );
      if (takeHullPoint !== undefined && pointCoords === undefined) {
        pointCoords = new Float64Array(pointCount * 3);
        for (let i: number = 0, o: number = 0; i < pointCount; ++i, o += 3) {
          const p: IAutoMovieVector3 = points[i]!;
          pointCoords[o] = p.x;
          pointCoords[o + 1] = p.y;
          pointCoords[o + 2] = p.z;
        }
      }
      return boundTurnedPoints(
        takeHullPoint === undefined ? extremeCoords : pointCoords!,
        matrix,
        center.x,
        center.y,
        center.z,
        takeHullPoint,
      );
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (center, rotation) =>
      boundRotatedPhysicalBox(center, rotation, half, matrix);
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
