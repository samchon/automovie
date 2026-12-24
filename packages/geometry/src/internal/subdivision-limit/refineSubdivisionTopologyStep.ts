import type { IAutoMovieSubdivisionTopology } from "@automovie/interface";

import { refineSubdivisionTopology } from "../subdivision-refinement/refineSubdivisionTopology";
import { refineSubdivisionUvs } from "../subdivision-refinement/refineSubdivisionUvs";
import { subdivisionVertexMasks } from "../subdivision-refinement/subdivisionVertexMasks";

/**
 * Advance Catmull-Clark topology, optional face-varying UVs, and optional
 * parent-face indices by one level without computing unused 3D vertex positions.
 */
export function refineSubdivisionTopologyStep(
  topology: IAutoMovieSubdivisionTopology,
  uvs: readonly number[] | null,
  cornerUvs: readonly number[] | null,
  parameterFaces: readonly number[] | null,
): {
  topology: IAutoMovieSubdivisionTopology;
  uvs: number[] | null;
  cornerUvs: number[] | null;
  parameterFaces: number[] | null;
} {
  const refined = uvs === null || cornerUvs === null
    ? null
    : refineSubdivisionUvs(
        topology,
        uvs,
        cornerUvs,
        subdivisionVertexMasks(topology),
      );
  return {
    topology: refineSubdivisionTopology(topology),
    uvs: refined?.uvs ?? null,
    cornerUvs: refined?.cornerUvs ?? null,
    // Each corner becomes one quad of the same parent face.
    parameterFaces: parameterFaces?.flatMap((face) => [face, face, face, face]) ?? null,
  };
}
