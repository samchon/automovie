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
 * Is a point inside or on a closed shell?
 *
 * The shell is not validated here, so its triples are admitted as the
 * arithmetic can read them: a triple naming a missing vertex and
 * a trailing incomplete triple are dropped before the winding query, which
 * would refuse them, and a shell with no triangle left contains nothing. For a
 * closed consistently wound shell, inward void walls cancel the outer winding
 * in the void, so the void reads empty.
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
