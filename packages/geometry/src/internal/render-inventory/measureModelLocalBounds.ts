import type {
  IAutoMovieModel,
  IAutoMovieRealizeGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";
import { measureReductionBounds } from "../mesh-reduction/measureReductionBounds";
import { rotateVector } from "../rotation/quaternion/rotateVector";

/**
 * Compute camera-independent conservative local AABB and outward-rounded bounding
 * sphere across all realized parts of a model (mesh, primitive, and bicubic-atlas).
 */
export function measureModelLocalBounds(
  model: IAutoMovieModel,
  parts: readonly IAutoMovieRealizeGeometry.IResult[],
): IReducedMeshCertificate["bounds"] {
  if (model.parts.length === 1 && !model.parts[0]!.transform) {
    const pos = parts[0]!.mesh.positions;
    return measureReductionBounds(pos, pos.length / 3);
  }
  const pts: number[] = [];
  for (const [at, part] of model.parts.entries()) {
    const pos = parts[at]!.mesh.positions;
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
    }
  }
  return measureReductionBounds(pts, pts.length / 3);
}
