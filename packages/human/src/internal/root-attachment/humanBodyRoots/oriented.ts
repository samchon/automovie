import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";

import type { V } from "./V";
import { sub } from "./sub";

/*
 * Emit triangles, then reverse the new ones if their mean normal faces
 * away from the reference outward normal.
 */
export function oriented(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  reference: V,
  emit: () => void,
): void {
  const start: number = mesh.indices.length;
  emit();
  let sum: number = 0;
  for (let i: number = start; i < mesh.indices.length; i += 3) {
    const a: V = AutoMovieHumanLoftMesh.position(mesh, mesh.indices[i]!);
    const b: V = AutoMovieHumanLoftMesh.position(mesh, mesh.indices[i + 1]!);
    const c: V = AutoMovieHumanLoftMesh.position(mesh, mesh.indices[i + 2]!);
    const u: V = sub(b, a);
    const v: V = sub(c, a);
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
