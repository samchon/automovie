/** Evaluated mesh, limit-fit convergence, extraordinary-vertex and cost report for a subdivision cage. */
export interface ISubdivisionCageMesh {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly charts: Float64Array;
  readonly physicalVertices: Int32Array;
  readonly parts: readonly string[];
  readonly extraordinaryVertices: {
    readonly count: number;
    readonly maxValence: number;
    readonly indices: readonly number[];
  };
  readonly initialShrinkage: number;
  readonly finalLimitError: number;
  readonly iterations: number;
  readonly converged: boolean;
  readonly failedReason: string | null;
  readonly maxExtraordinaryDihedralDeg: number;
  readonly foldedFaces: number;
  readonly evaluations: number;
  readonly allocatedBytes: number;
}
