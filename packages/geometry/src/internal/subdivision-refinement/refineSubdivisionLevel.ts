import type {
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import type { IRefineSubdivisionLevelRefined } from "./IRefineSubdivisionLevelRefined";
import type { IRefineSubdivisionLevelUvs } from "./IRefineSubdivisionLevelUvs";
import { buildSubdivisionTopology } from "./buildSubdivisionTopology";
import { decaySubdivisionSharpness } from "./decaySubdivisionSharpness";
import { refineSubdivisionPoints } from "./refineSubdivisionPoints";
import { refineSubdivisionUvs } from "./refineSubdivisionUvs";

export function refineSubdivisionLevel(
  level: IAutoMovieSubdivisionLevel,
): IAutoMovieSubdivisionLevel {
  const topology: IAutoMovieSubdivisionTopology = level.topology;
  const vertexCount: number = topology.vertexCount;
  const edgeCount: number = topology.edgeSharpness.length;
  const cornerCount: number = topology.faceVertices.length;
  const faceOffsets: number[] = topology.faceOffsets;
  const refined: IRefineSubdivisionLevelRefined = refineSubdivisionPoints(
    topology,
    level.positions,
  );

  const childOffsets: number[] = new Array<number>(cornerCount + 1);
  const childVertices: number[] = new Array<number>(cornerCount * 4);
  const parameterFaces: number[] = new Array<number>(cornerCount * 4);
  const parameterCorners: number[] = new Array<number>(cornerCount * 4);
  const parameterU: number[] = new Array<number>(cornerCount * 4);
  const parameterV: number[] = new Array<number>(cornerCount * 4);
  const srcFaces: number[] = level.parameterFaces;
  const srcCorners: number[] = level.parameterCorners;
  const srcU: number[] = level.parameterU;
  const srcV: number[] = level.parameterV;
  const faceVertices: number[] = topology.faceVertices;
  const cornerEdges: number[] = topology.cornerEdges;
  const faceBase: number = vertexCount + edgeCount;
  childOffsets[0] = 0;
  for (let f: number = 0; f < faceOffsets.length - 1; ++f) {
    const start: number = faceOffsets[f]!;
    const size: number = faceOffsets[f + 1]! - start;
    const split: boolean = level.cage && size !== 4;
    let centreU: number = 0;
    let centreV: number = 0;
    if (!split) {
      for (let c: number = start; c < start + size; ++c) {
        centreU += srcU[c]! / size;
        centreV += srcV[c]! / size;
      }
    }
    const faceVertex: number = faceBase + f;
    for (let k: number = 0; k < size; ++k) {
      const c: number = start + k;
      const after: number = k + 1 < size ? c + 1 : start;
      const before: number = k > 0 ? c - 1 : start + size - 1;
      const base: number = c * 4;
      childOffsets[c + 1] = base + 4;
      childVertices[base] = faceVertices[c]!;
      childVertices[base + 1] = vertexCount + cornerEdges[c]!;
      childVertices[base + 2] = faceVertex;
      childVertices[base + 3] = vertexCount + cornerEdges[before]!;
      const pFace: number = srcFaces[c]!;
      const pCorner: number = split ? k : srcCorners[c]!;
      parameterFaces[base] = pFace;
      parameterFaces[base + 1] = pFace;
      parameterFaces[base + 2] = pFace;
      parameterFaces[base + 3] = pFace;
      parameterCorners[base] = pCorner;
      parameterCorners[base + 1] = pCorner;
      parameterCorners[base + 2] = pCorner;
      parameterCorners[base + 3] = pCorner;
      if (split) {
        parameterU[base] = 0;
        parameterU[base + 1] = 1;
        parameterU[base + 2] = 1;
        parameterU[base + 3] = 0;
        parameterV[base] = 0;
        parameterV[base + 1] = 0;
        parameterV[base + 2] = 1;
        parameterV[base + 3] = 1;
      } else {
        const u0: number = srcU[c]!;
        const v0: number = srcV[c]!;
        parameterU[base] = u0;
        parameterU[base + 1] = (u0 + srcU[after]!) / 2;
        parameterU[base + 2] = centreU;
        parameterU[base + 3] = (u0 + srcU[before]!) / 2;
        parameterV[base] = v0;
        parameterV[base + 1] = (v0 + srcV[after]!) / 2;
        parameterV[base + 2] = centreV;
        parameterV[base + 3] = (v0 + srcV[before]!) / 2;
      }
    }
  }

  const inherited: Float64Array = new Float64Array(edgeCount);
  for (let edge: number = 0; edge < edgeCount; ++edge)
    inherited[edge] =
      topology.edgeCorners[2 * edge + 1] === -1
        ? 10
        : decaySubdivisionSharpness(topology.edgeSharpness[edge]!);
  const child: IAutoMovieSubdivisionTopology = buildSubdivisionTopology(
    faceBase + faceOffsets.length - 1,
    childOffsets,
    childVertices,
    (a: number, b: number): number => {
      const corner: number = a < b ? a : b;
      const middle: number = a < b ? b : a;
      return corner < vertexCount &&
        middle >= vertexCount &&
        middle < faceBase
        ? inherited[middle - vertexCount]!
        : 0;
    },
  );
  const uvs: IRefineSubdivisionLevelUvs | null =
    level.uvs === null || level.cornerUvs === null
      ? null
      : refineSubdivisionUvs(
          topology,
          level.uvs,
          level.cornerUvs,
          refined.masks,
        );
  return {
    topology: child,
    positions: refined.points,
    uvs: uvs?.uvs ?? null,
    cornerUvs: uvs?.cornerUvs ?? null,
    cage: false,
    parameterFaces,
    parameterCorners,
    parameterU,
    parameterV,
  };
}
