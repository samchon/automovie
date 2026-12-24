import type {
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import type { IRefineSubdivisionLevelRefined } from "./IRefineSubdivisionLevelRefined";
import type { IRefineSubdivisionLevelUvs } from "./IRefineSubdivisionLevelUvs";
import { refineSubdivisionPoints } from "./refineSubdivisionPoints";
import { refineSubdivisionTopology } from "./refineSubdivisionTopology";
import { refineSubdivisionUvs } from "./refineSubdivisionUvs";

export function refineSubdivisionLevel(
  level: IAutoMovieSubdivisionLevel,
): IAutoMovieSubdivisionLevel {
  const topology: IAutoMovieSubdivisionTopology = level.topology;
  const cornerCount: number = topology.faceVertices.length;
  const faceOffsets: number[] = topology.faceOffsets;
  const refined: IRefineSubdivisionLevelRefined = refineSubdivisionPoints(
    topology,
    level.positions,
  );

  const parameterFaces: number[] = new Array<number>(cornerCount * 4);
  const parameterCorners: number[] = new Array<number>(cornerCount * 4);
  const parameterU: number[] = new Array<number>(cornerCount * 4);
  const parameterV: number[] = new Array<number>(cornerCount * 4);
  const srcFaces: number[] = level.parameterFaces;
  const srcCorners: number[] = level.parameterCorners;
  const srcU: number[] = level.parameterU;
  const srcV: number[] = level.parameterV;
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
    for (let k: number = 0; k < size; ++k) {
      const c: number = start + k;
      const after: number = k + 1 < size ? c + 1 : start;
      const before: number = k > 0 ? c - 1 : start + size - 1;
      const base: number = c * 4;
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
    topology: refineSubdivisionTopology(topology),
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
