import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";

/**
 * Add one edge to a prepared probe index.
 *
 * The result equals `prepareSolidMeshProbeIndex` over the indexed edges with
 * this one appended. As the newest edge it follows every edge with an equal
 * `u` minimum, and its endpoints, already boundary vertices, leave the vertex
 * order unchanged. Null leaves the case to a full preparation: an edge that
 * preparation rejects, an endpoint not yet indexed, or a `u` minimum that is
 * not finite, whose sort order only the full sort defines.
 */
export function solidMeshPlanProbeInsert(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  index: ISolidMeshProbeIndex,
  edge: IAutoMovieSolidMeshConstraints.ISegment,
): ISolidMeshProbeIndex | null {
  const pa: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(edge.a);
  const pb: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(edge.b);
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
  const uMin: number = pa[0] < pb[0] ? pa[0] : pb[0];
  const uMax: number = pa[0] > pb[0] ? pa[0] : pb[0];
  if (
    !Number.isFinite(uMin) ||
    !indexed(edge.a, pa[0]) ||
    !indexed(edge.b, pb[0])
  )
    return null;
  const count: number = index.edgeCount;
  for (let i: number = 0; i < count; ++i)
    if (!Number.isFinite(index.edgeUMin[i]!)) return null;
  let lo: number = 0;
  let hi: number = count;
  while (lo < hi) {
    const mid: number = (lo + hi) >> 1;
    if (index.edgeUMin[mid]! <= uMin) lo = mid + 1;
    else hi = mid;
  }
  const at: number = lo;
  const edgeUMax: Float64Array = float64(index.edgeUMax, uMax);
  const blockSize: number = index.blockSize;
  const blockMaxU: Float64Array = new Float64Array(
    Math.ceil((count + 1) / blockSize),
  );
  for (let b: number = 0; b < blockMaxU.length; ++b) blockMaxU[b] = -Infinity;
  for (let i: number = 0; i <= count; ++i) {
    const block: number = (i / blockSize) | 0;
    if (edgeUMax[i]! > blockMaxU[block]!) blockMaxU[block] = edgeUMax[i]!;
  }
  return {
    vertexCount: index.vertexCount,
    vertexIds: index.vertexIds,
    vertexU: index.vertexU,
    vertexV: index.vertexV,
    edgeCount: count + 1,
    edgeA: int32(index.edgeA, edge.a),
    edgeB: int32(index.edgeB, edge.b),
    edgeTurn: int32(index.edgeTurn, edge.turn),
    edgeAX: float64(index.edgeAX, pa[0]),
    edgeAY: float64(index.edgeAY, pa[1]),
    edgeBX: float64(index.edgeBX, pb[0]),
    edgeBY: float64(index.edgeBY, pb[1]),
    edgeUMin: float64(index.edgeUMin, uMin),
    edgeUMax,
    blockSize,
    blockMaxU,
  };

  /** Whether a vertex is among the indexed boundary vertices. */
  function indexed(id: number, u: number): boolean {
    let low: number = 0;
    let high: number = index.vertexCount;
    while (low < high) {
      const mid: number = (low + high) >> 1;
      if (index.vertexU[mid]! < u) low = mid + 1;
      else high = mid;
    }
    for (
      let i: number = low;
      i < index.vertexCount && index.vertexU[i] === u;
      ++i
    )
      if (index.vertexIds[i] === id) return true;
    return false;
  }

  /** Copy a column with `value` placed at `at`. */
  function int32(source: Int32Array, value: number): Int32Array {
    const target: Int32Array = new Int32Array(count + 1);
    target.set(source.subarray(0, at), 0);
    target[at] = value;
    target.set(source.subarray(at, count), at + 1);
    return target;
  }

  /** Copy a column with `value` placed at `at`. */
  function float64(source: Float64Array, value: number): Float64Array {
    const target: Float64Array = new Float64Array(count + 1);
    target.set(source.subarray(0, at), 0);
    target[at] = value;
    target.set(source.subarray(at, count), at + 1);
    return target;
  }
}
