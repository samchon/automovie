import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";

/**
 * Measure the square metres that a part shows along a direction, each side of a fold
 * for itself. A closed part shows as much from the front as from behind, and of an open
 * sheet the greater side counts.
 *
 * @param direction A unit direction in the model's frame.
 */
export function facingArea(
  part: Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">, direction: IAutoMovieVector3,
): number {
  const { rotation, scale } = part.transform ?? identity();
  const mesh = realizeGeometry(part.geometry, "complete").mesh;
  const { positions } = mesh;
  // An area vector follows a map by its cofactors.
  const local: IAutoMovieVector3 = rotateVector(inverse(rotation), direction);
  const x: number = local.x * scale.y * scale.z;
  const y: number = local.y * scale.z * scale.x;
  const z: number = local.z * scale.x * scale.y;
  let front: number = 0;
  let back: number = 0;
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, part.id);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const area: number = (x * (uy * vz -
      uz * vy) +
      y * (uz * vx -
      ux * vz) +
      z * (ux * vy -
      uy * vx)) /
      2;
    if (area > 0) front += area;
    else back -= area;
  }
  return Math.max(front, back);
}
