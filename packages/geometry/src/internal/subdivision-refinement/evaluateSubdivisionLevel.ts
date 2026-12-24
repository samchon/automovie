import type {
  IAutoMovieLimitSubdivisionLevel,
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionParameter,
  IAutoMovieSubdivisionSurface,
} from "@automovie/interface";

import { limitSubdivisionLevel } from "../subdivision-ring/limitSubdivisionLevel";

/**
 * Evaluate a completed quad generating level at its existing topology.
 *
 * Each face in the input must have four corners. A level-zero quad cage
 * qualifies directly. Refine a polygonal cage once before passing its level
 * here. The result shares the level's face, position and UV buffers and
 * supplies limit positions, normals and source-face parameters.
 *
 * @param level Completed quad topology and its generating coordinates.
 * @returns Quad surface in the level's cage-local metre frame.
 * @throws Error for a nonquad input level or unresolved limit evaluation.
 */
export function evaluateSubdivisionLevel(
  level: IAutoMovieSubdivisionLevel,
): IAutoMovieSubdivisionSurface {
  const offsets: readonly number[] = level.topology.faceOffsets;
  for (let f: number = 0; f + 1 < offsets.length; ++f)
    if (offsets[f + 1]! - offsets[f]! !== 4)
      throw new Error(
        "Subdivision evaluation requires a quad generating level",
      );
  const limit: IAutoMovieLimitSubdivisionLevel.IResult =
    limitSubdivisionLevel(level);
  const parameters: IAutoMovieSubdivisionParameter[] =
    new Array<IAutoMovieSubdivisionParameter>(level.topology.vertexCount);
  level.topology.faceVertices.forEach((v: number, c: number): void => {
    if (parameters[v] !== undefined) return;
    parameters[v] = {
      face: level.parameterFaces[c]!,
      corner:
        level.parameterCorners[c] === -1 ? null : level.parameterCorners[c]!,
      u: level.parameterU[c]!,
      v: level.parameterV[c]!,
    };
  });
  return {
    positions: level.positions,
    limitPositions: limit.positions,
    faces: level.topology.faceVertices,
    normals: limit.normals,
    normalFaces: limit.cornerNormals,
    uvs: level.uvs,
    uvFaces: level.cornerUvs,
    parameters,
  };
}
