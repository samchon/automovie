import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPatchMesh } from "./IPatchMesh";
import { patchTriangleNormal } from "./patchTriangleNormal";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Displace the free vertices of a patch, unless a triangle would keep less than
 * a share of its area along its old normal: the metric in which a displacement
 * was solved holds only near the old mesh.
 *
 * @returns Greatest distance a vertex moved, or null with the mesh unchanged.
 */
export function movePatch(
  mesh: IPatchMesh,
  by: (vertex: number, axis: number) => number,
): number | null {
  const { positions, triangles, fixed } = mesh;
  const old: number[] = [...positions];
  const steps: Float64Array = Float64Array.from(positions, (_, i) =>
    i < 3 * fixed ? 0 : by(Math.floor(i / 3) - fixed, i % 3),
  );
  const normals: AutoMovieVector3Tuple[] = [];
  const facing = (t: number): AutoMovieVector3Tuple =>
    patchTriangleNormal(
      positions,
      triangles[t]!,
      triangles[t + 1]!,
      triangles[t + 2]!,
    );
  for (let t: number = 0; t < triangles.length; t += 3) normals.push(facing(t));
  for (let i: number = 3 * fixed; i < positions.length; ++i)
    positions[i] = old[i]! + steps[i]!;
  const holds: boolean = normals.every((n, i) => {
    const m: AutoMovieVector3Tuple = facing(3 * i);
    return (
      m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >=
      KEPT * (n[0] * n[0] + n[1] * n[1] + n[2] * n[2])
    );
  });
  if (!holds) {
    for (let i: number = 3 * fixed; i < positions.length; ++i)
      positions[i] = old[i]!;
    return null;
  }
  let greatest: number = 0;
  for (let v: number = fixed; 3 * v < steps.length; ++v)
    greatest = Math.max(
      greatest,
      hypotBinary64(steps[3 * v]!, steps[3 * v + 1]!, steps[3 * v + 2]!),
    );
  return greatest;
}

/** Least share of its area that a triangle keeps, seen along its old normal. */
const KEPT: number = 0.25;
