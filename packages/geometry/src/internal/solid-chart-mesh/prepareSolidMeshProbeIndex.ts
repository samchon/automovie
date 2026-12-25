import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { ISolidMeshProbeIndex } from "./ISolidMeshProbeIndex";

/**
 * Build a flat `u`-sorted probe index for `edges` against `vertices`.
 *
 * Returns `null` if any edge references a missing vertex ID so callers fall
 * back to the unindexed path and emit the exact refusal message.
 */
export function prepareSolidMeshProbeIndex(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
): ISolidMeshProbeIndex | null {
  const edgeCount: number = edges.length;
  const rawOrder: number[] = new Array<number>(edgeCount);
  const rawUMin: Float64Array = new Float64Array(edgeCount);
  const uniqueSet: Set<number> = new Set();
  for (let i: number = 0; i < edgeCount; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = edges[i]!;
    const pa: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      edge.a,
    );
    const pb: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      edge.b,
    );
    if (
      pa === undefined ||
      pb === undefined ||
      !Number.isInteger(edge.a) ||
      !Number.isInteger(edge.b) ||
      !Number.isInteger(edge.turn) ||
      edge.a < 0 ||
      edge.b < 0 ||
      edge.a > 0x7fffffff ||
      edge.b > 0x7fffffff ||
      edge.turn < -0x7fffffff ||
      edge.turn > 0x7fffffff
    )
      return null;
    rawOrder[i] = i;
    rawUMin[i] = pa[0] < pb[0] ? pa[0] : pb[0];
    uniqueSet.add(edge.a);
    uniqueSet.add(edge.b);
  }
  rawOrder.sort((a: number, b: number): number => {
    const diff: number = rawUMin[a]! - rawUMin[b]!;
    return diff !== 0 ? diff : a - b;
  });

  const edgeA: Int32Array = new Int32Array(edgeCount);
  const edgeB: Int32Array = new Int32Array(edgeCount);
  const edgeTurn: Int32Array = new Int32Array(edgeCount);
  const edgeAX: Float64Array = new Float64Array(edgeCount);
  const edgeAY: Float64Array = new Float64Array(edgeCount);
  const edgeBX: Float64Array = new Float64Array(edgeCount);
  const edgeBY: Float64Array = new Float64Array(edgeCount);
  const edgeUMin: Float64Array = new Float64Array(edgeCount);
  const edgeUMax: Float64Array = new Float64Array(edgeCount);
  const blockCount: number = Math.ceil(edgeCount / PROBE_INDEX_BLOCK_SIZE);
  const blockMaxU: Float64Array = new Float64Array(blockCount);

  for (let b: number = 0; b < blockCount; ++b) blockMaxU[b] = -Infinity;

  for (let i: number = 0; i < edgeCount; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = edges[rawOrder[i]!]!;
    const pa: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
    const pb: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
    const uMin: number = pa[0] < pb[0] ? pa[0] : pb[0];
    const uMax: number = pa[0] > pb[0] ? pa[0] : pb[0];
    edgeA[i] = edge.a;
    edgeB[i] = edge.b;
    edgeTurn[i] = edge.turn;
    edgeAX[i] = pa[0];
    edgeAY[i] = pa[1];
    edgeBX[i] = pb[0];
    edgeBY[i] = pb[1];
    edgeUMin[i] = uMin;
    edgeUMax[i] = uMax;
    const block: number = (i / PROBE_INDEX_BLOCK_SIZE) | 0;
    if (uMax > blockMaxU[block]!) blockMaxU[block] = uMax;
  }

  const uniqueList: number[] = [...uniqueSet];
  uniqueList.sort((a: number, b: number): number => {
    const diff: number = vertices.get(a)![0] - vertices.get(b)![0];
    return diff !== 0 ? diff : a - b;
  });
  const vertexCount: number = uniqueList.length;
  const vertexIds: Int32Array = new Int32Array(vertexCount);
  const vertexU: Float64Array = new Float64Array(vertexCount);
  const vertexV: Float64Array = new Float64Array(vertexCount);
  for (let i: number = 0; i < vertexCount; ++i) {
    const id: number = uniqueList[i]!;
    const p: Readonly<AutoMovieVector2Tuple> = vertices.get(id)!;
    vertexIds[i] = id;
    vertexU[i] = p[0];
    vertexV[i] = p[1];
  }

  return {
    vertexCount,
    vertexIds,
    vertexU,
    vertexV,
    edgeCount,
    edgeA,
    edgeB,
    edgeTurn,
    edgeAX,
    edgeAY,
    edgeBX,
    edgeBY,
    edgeUMin,
    edgeUMax,
    blockSize: PROBE_INDEX_BLOCK_SIZE,
    blockMaxU,
  };
}

const PROBE_INDEX_BLOCK_SIZE: number = 32;
