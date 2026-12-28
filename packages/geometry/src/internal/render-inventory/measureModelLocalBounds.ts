import type { IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";

import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";
import { rotateVector } from "../rotation/quaternion/rotateVector";

const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;
const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;

/**
 * Compute camera-independent conservative local AABB and outward-rounded bounding
 * sphere across all realized parts of a model (mesh, primitive, and bicubic-atlas).
 */
export function measureModelLocalBounds(
  model: IAutoMovieModel,
): IReducedMeshCertificate["bounds"] {
  let minX: number = Infinity, minY: number = Infinity, minZ: number = Infinity;
  let maxX: number = -Infinity, maxY: number = -Infinity, maxZ: number = -Infinity;
  const pts: number[] = [];
  for (const part of model.parts) {
    const pos =
      part.geometry.type === "mesh"
        ? part.geometry.mesh.positions
        : realizeGeometry(part.geometry).mesh.positions;
    const t = part.transform;
    const count: number = Math.floor(pos.length / 3);
    for (let i: number = 0; i < count; ++i) {
      let x: number = pos[3 * i]!;
      let y: number = pos[3 * i + 1]!;
      let z: number = pos[3 * i + 2]!;
      if (t) {
        if (t.scale) {
          x *= t.scale.x;
          y *= t.scale.y;
          z *= t.scale.z;
        }
        const rotated: IAutoMovieVector3 = rotateVector(t.rotation, { x, y, z });
        x = rotated.x + t.translation.x;
        y = rotated.y + t.translation.y;
        z = rotated.z + t.translation.z;
      }
      pts.push(x, y, z);
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
  }
  if (pts.length === 0) {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return { min: zero, max: zero, sphere: { center: zero, radius: 0 } };
  }
  const cx: number = 0.5 * (minX + maxX);
  const cy: number = 0.5 * (minY + maxY);
  const cz: number = 0.5 * (minZ + maxZ);
  let radiusSq: number = 0;
  for (let i: number = 0; i < pts.length; i += 3) {
    const dx: number = pts[i]! - cx;
    const dy: number = pts[i + 1]! - cy;
    const dz: number = pts[i + 2]! - cz;
    const sq: number = dx * dx + dy * dy + dz * dz;
    if (sq > radiusSq) radiusSq = sq;
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    sphere: {
      center: { x: cx, y: cy, z: cz },
      radius: Math.sqrt(radiusSq) * OUTWARD_SCALE,
    },
  };
}
