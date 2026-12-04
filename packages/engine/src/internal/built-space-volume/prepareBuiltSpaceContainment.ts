import type { IAutoMovieBuiltSpace, IAutoMovieMeshWinding, IAutoMovieSpaceShell, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import { builtSpaceContainmentSlack } from "../built-space-slice/builtSpaceContainmentSlack";

/** Prepare the containment predicate for one logical space's stated volume. */
export function prepareBuiltSpaceContainment(
  space: IAutoMovieBuiltSpace,
): (point: IAutoMovieVector3) => boolean {
  if (space.shell !== undefined)
    return prepareSpaceShellContainsPoint(space.shell);
  const cells = space.cells.map((cell) =>
    cell.planes.map((plane) => ({
      normal: plane.normal,
      limit: plane.offset + builtSpaceContainmentSlack,
    })),
  );
  return (point) => cells.some((cell) =>
    cell.every(
      ({ normal, limit }): boolean =>
        normal.x * point.x +
          normal.y * point.y +
          normal.z * point.z <= limit,
    ),
  );
}

/**
 * Bind a boundary-inclusive space-shell winding query.
 *
 * Skip invalid and incomplete index triples. No remaining triangles means
 * empty volume. A consistently inward-wound void cancels the outer winding.
 */
function prepareSpaceShellContainsPoint(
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
