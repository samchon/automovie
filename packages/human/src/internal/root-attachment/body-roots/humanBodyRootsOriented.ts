import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftMesh,
} from "@automovie/interface";

import { humanLoftMeshPosition } from "../../loft-sampling/loft-mesh/humanLoftMeshPosition";

/**
 * Emit triangles, then reverse the new ones if their mean normal faces
 * away from the reference outward normal.
 */
export function humanBodyRootsOriented(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  reference: AutoMovieVector3Tuple,
  emit: () => void,
): void {
  const start: number = mesh.indices.length;
  emit();
  let sum: number = 0;
  for (let i: number = start; i < mesh.indices.length; i += 3) {
    const a: AutoMovieVector3Tuple = humanLoftMeshPosition(
      mesh,
      mesh.indices[i]!,
    );
    const b: AutoMovieVector3Tuple = humanLoftMeshPosition(
      mesh,
      mesh.indices[i + 1]!,
    );
    const c: AutoMovieVector3Tuple = humanLoftMeshPosition(
      mesh,
      mesh.indices[i + 2]!,
    );
    const u: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(b, a);
    const v: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(c, a);
    sum +=
      (u[1] * v[2] - u[2] * v[1]) * reference[0] +
      (u[2] * v[0] - u[0] * v[2]) * reference[1] +
      (u[0] * v[1] - u[1] * v[0]) * reference[2];
  }
  if (sum >= 0) return;
  for (let i: number = start; i < mesh.indices.length; i += 3) {
    const b: number = mesh.indices[i + 1]!;
    mesh.indices[i + 1] = mesh.indices[i + 2]!;
    mesh.indices[i + 2] = b;
  }
}
