import type {
  IAutoMovieMeshWinding,
  IAutoMovieSpaceShell,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEngineGeometry,
} from "../../geometry/AutoMovieEngineGeometry";

/**
 * Bind a boundary-inclusive space-shell winding query.
 *
 * Skip invalid and incomplete index triples. No remaining triangles means
 * empty volume. A consistently inward-wound void cancels the outer winding.
 */
export function prepareSpaceShellContainsPoint(
  shell: IAutoMovieSpaceShell,
): (point: IAutoMovieVector3) => boolean {
  const positions: number[] = [];
  for (let face: number = 0; face + 2 < shell.triangles.length; face += 3) {
    const corners: IAutoMovieVector3[] = [];
    for (let corner: number = 0; corner < 3; ++corner) {
      const vertex: IAutoMovieVector3 | undefined =
        shell.vertices[shell.triangles[face + corner]!];
      if (vertex === undefined) break;
      corners.push(vertex);
    }
    if (corners.length < 3) continue;
    for (const corner of corners) positions.push(corner.x, corner.y, corner.z);
  }
  if (positions.length === 0) return () => false;
  try {
    const winding = AutoMovieEngineGeometry.createMeshWindingQuery({
      positions,
      normals: null,
      uvs: null,
      indices: null,
      skin: null,
    });
    return (point) => {
      const answer: IAutoMovieMeshWinding = winding([
        point.x,
        point.y,
        point.z,
      ]);
      return answer.surface || answer.inside;
    };
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
