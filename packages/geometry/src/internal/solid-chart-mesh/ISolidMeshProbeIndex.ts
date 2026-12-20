/**
 * Face-wide sorted `u`-interval index over mesh constraint edges and unique
 * boundary vertices. Built once per face in `solidMeshPlanComponents` and
 * reused across all walk visibility probes to avoid repeated `O(E)` map scans.
 */
export interface ISolidMeshProbeIndex {
  readonly vertexCount: number;
  readonly vertexIds: Int32Array;
  readonly vertexU: Float64Array;
  readonly vertexV: Float64Array;
  readonly edgeCount: number;
  readonly edgeA: Int32Array;
  readonly edgeB: Int32Array;
  readonly edgeTurn: Int32Array;
  readonly edgeAX: Float64Array;
  readonly edgeAY: Float64Array;
  readonly edgeBX: Float64Array;
  readonly edgeBY: Float64Array;
  readonly edgeUMin: Float64Array;
  readonly edgeUMax: Float64Array;
  readonly blockSize: number;
  readonly blockMaxU: Float64Array;
}
