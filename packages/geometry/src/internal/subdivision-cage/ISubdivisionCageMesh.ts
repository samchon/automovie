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
  /** Largest distance between a target and the limit position of the given cage, or 0 without targets. */
  readonly initialShrinkage: number;
  /** The same distance measured on the published cage, or 0 without targets. */
  readonly finalLimitError: number;
  readonly iterations: number;
  /** Whether every limit position lies within the tolerance of its target. */
  readonly converged: boolean;
  /**
   * `diverged`, `max-iterations-exceeded`, `breakdown` when the iteration
   * found no further direction, or `pinned-target-out-of-tolerance` when only
   * pinned vertices miss their targets. The cage is then the best measured one.
   */
  readonly failedReason: string | null;
  /** Largest angle between adjacent triangles across smooth edges at extraordinary vertices. */
  readonly maxExtraordinaryDihedralDeg: number;
  /** Triangles without area. */
  readonly foldedFaces: number;
  /** Vertex positions computed by fitting, subdivision and projection. */
  readonly evaluations: number;
  /** Bytes of the returned arrays and of the triangle normals kept for the angle. */
  readonly allocatedBytes: number;
}
