import type {
  IAutoMovieSubdivisionStencil,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import { refineSubdivisionStencils } from "../subdivision-fitting/refineSubdivisionStencils";
import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { prepareSubdivisionRingPositionWeights } from "../subdivision-ring/prepareSubdivisionRingPositionWeights";
import { stencilSubdivisionGraphLimit } from "./stencilSubdivisionGraphLimit";

/**
 * Catmull-Clark limit position rows over a quad topology's own vertex order.
 *
 * Vertices whose incident edges are smooth or boundary use the direct limit
 * masks of `stencilSubdivisionGraphLimit`, which equal the smooth and boundary
 * ring masks. Vertices incident to any interior sharp or fractional crease
 * compose one refinement step with `refineSubdivisionStencils` and apply the
 * exact ring limit position weights of
 * `prepareSubdivisionRingPositionWeights`, including semi-sharp decay.
 */
export function limitSubdivisionTopologyRows(
  topology: IAutoMovieSubdivisionTopology,
  sourceRows: ReadonlyArray<ReadonlyMap<number, number>>,
): Array<Map<number, number>> {
  const vertexCount: number = topology.vertexCount;
  const edgeCount: number = topology.edgeSharpness.length;
  const custom: boolean[] = new Array<boolean>(vertexCount).fill(false);
  for (let e: number = 0; e < edgeCount; ++e)
    if (
      topology.edgeCorners[2 * e + 1] !== -1 &&
      topology.edgeSharpness[e]! > 0
    ) {
      custom[topology.edgeVertices[2 * e]!] = true;
      custom[topology.edgeVertices[2 * e + 1]!] = true;
    }
  const faces: number[][] = [];
  for (let f: number = 0; f + 1 < topology.faceOffsets.length; ++f)
    faces.push(
      topology.faceVertices.slice(
        topology.faceOffsets[f]!,
        topology.faceOffsets[f + 1]!,
      ),
    );
  const direct: IAutoMovieSubdivisionStencil = stencilSubdivisionGraphLimit(
    faces,
    vertexCount,
  );
  const nextRows: Array<Map<number, number>> | null = custom.some(
    (flag: boolean): boolean => flag,
  )
    ? refineSubdivisionStencils(topology, sourceRows)
    : null;
  const cache: Map<string, number[]> = new Map();
  const result: Array<Map<number, number>> = new Array<Map<number, number>>(
    vertexCount,
  );
  for (let v: number = 0; v < vertexCount; ++v) {
    const row: Map<number, number> = new Map();
    if (custom[v] && nextRows !== null) {
      const fanEdges: number[] = topology.fanEdges.slice(
        topology.fanEdgeOffsets[v]!,
        topology.fanEdgeOffsets[v + 1]!,
      );
      const fanCorners: number[] = topology.fanCorners.slice(
        topology.fanCornerOffsets[v]!,
        topology.fanCornerOffsets[v + 1]!,
      );
      const sharpness: number[] = fanEdges.map((e: number): number =>
        decaySubdivisionSharpness(topology.edgeSharpness[e]!),
      );
      const key: string = `${fanCorners.length}:${sharpness.join(",")}`;
      let ringWeights: number[] | undefined = cache.get(key);
      if (ringWeights === undefined) {
        ringWeights = prepareSubdivisionRingPositionWeights(
          sharpness,
          fanCorners.length,
        );
        cache.set(key, ringWeights);
      }
      addWeighted(row, nextRows[v]!, ringWeights[0]!);
      fanEdges.forEach((e: number, i: number): void => {
        addWeighted(row, nextRows[vertexCount + e]!, ringWeights![1 + i]!);
      });
      fanCorners.forEach((corner: number, i: number): void => {
        const face: number = topology.cornerFaces[corner]!;
        addWeighted(
          row,
          nextRows[vertexCount + edgeCount + face]!,
          ringWeights![1 + fanEdges.length + i]!,
        );
      });
    } else
      for (let k: number = direct.offsets[v]!; k < direct.offsets[v + 1]!; ++k)
        addWeighted(row, sourceRows[direct.indices[k]!]!, direct.weights[k]!);
    result[v] = row;
  }
  return result;
}

function addWeighted(
  target: Map<number, number>,
  source: ReadonlyMap<number, number>,
  weight: number,
): void {
  if (weight === 0) return;
  for (const [index, value] of source)
    target.set(index, (target.get(index) ?? 0) + value * weight);
}
