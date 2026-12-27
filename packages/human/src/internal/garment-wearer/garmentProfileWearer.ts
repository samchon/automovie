import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryResultOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanoidSurfaceProfile } from "../humanoid-surfaces/IHumanoidSurfaceProfile";
import { HUMAN_GARMENT_PAIRS } from "./HUMAN_GARMENT_PAIRS";

const buildPhysicalHullFaces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const weldMeshVertices = AutoMovieGeometryMath.weldMeshVertices;
const tessellate = AutoMovieGeometryPrimitiveMeshingOperations.tessellate;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;

/**
 * Read a body's colliders as the surface a garment lies on.
 *
 * Each collider becomes the convex hull of its points, a round one that of its
 * drawn vertices, so each is closed by itself where neighbours overlap. Shapes
 * kept for the simulation alone stay out.
 */
export function garmentProfileWearer(
  profile: Pick<IHumanoidSurfaceProfile, "segments">,
): IAutoMovieResult<IAutoMovieGarmentWearer, IAutoMovieGeometryError, null> {
  const positions: number[] = [];
  const indices: number[] = [];
  const joints: Partial<Record<string, IAutoMovieVector3>> = {};
  for (const { bone, neutral, shapes } of profile.segments) {
    joints[bone] = { ...neutral.position };
    for (const shape of shapes) {
      const { faces, vertices } = readHull(shape);
      if (faces.length === 0)
        return refuseGeometry("mesh", "A collider encloses no volume", {
          path: `segments[${bone}].shapes[${shape.id}]`,
        });
      const rows: Map<IAutoMovieVector3, number> = new Map();
      for (const vertex of vertices) {
        rows.set(vertex, positions.length / 3);
        const local: IAutoMovieVector3 = add(
          shape.transform.position,
          rotateVector(shape.transform.rotation, vertex),
        );
        const { x, y, z } = add(
          neutral.position,
          rotateVector(neutral.rotation, local),
        );
        positions.push(x, y, z);
      }
      for (const { loop } of faces)
        for (let i: number = 2; i < loop.length; ++i)
          indices.push(rows.get(loop[0]!)!, rows.get(loop[i - 1]!)!, rows.get(loop[i]!)!);
    }
  }
  return {
    success: true,
    value: { positions, indices, joints, pairs: HUMAN_GARMENT_PAIRS },
  };
}

function readHull(
  shape: IAutoMoviePhysicalShape,
): IAutoMoviePhysicalHullFaces.IHull {
  if (shape.kind === "hull")
    return shape.hull ?? buildPhysicalHullFaces(shape.points, false);
  const { positions } = tessellate(
    shape.kind === "box"
      ? {
          type: "box",
          width: 2 * shape.halfExtents.x,
          height: 2 * shape.halfExtents.y,
          depth: 2 * shape.halfExtents.z,
        }
      : shape.kind === "sphere"
        ? { type: "sphere", radius: shape.radius }
        : {
            type: "capsule",
            radius: shape.radius,
            height: 2 * shape.halfLength,
          },
  );
  // Faces drawn apart repeat their corners, and a hull takes each point once.
  const points: IAutoMovieVector3[] = [];
  for (const [i, vertex] of weldMeshVertices(positions).vertices.entries())
    points[vertex] ??=
      { x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! };
  return buildPhysicalHullFaces(points, false);
}
