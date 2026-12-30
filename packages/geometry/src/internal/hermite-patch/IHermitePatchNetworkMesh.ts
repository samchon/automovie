/** Evaluated triangle mesh and continuity diagnostics for a Hermite patch network. */
export interface IHermitePatchNetworkMesh {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly charts: Float64Array;
  readonly physicalVertices: Int32Array;
  readonly parts: readonly string[];
  /** Maximum discrete triangle dihedral across non-crease shared borders (includes chord faceting). */
  readonly maxSmoothSeamAngleDeg: number;
  /** Maximum analytic tangent-plane angle mismatch across non-crease shared borders (zero on G1 ribbons). */
  readonly maxSmoothTangentGapDeg: number;
  readonly maxCreaseSeamAngleDeg: number;
  readonly foldedFaces: number;
  readonly evaluations: number;
  readonly allocatedBytes: number;
}
