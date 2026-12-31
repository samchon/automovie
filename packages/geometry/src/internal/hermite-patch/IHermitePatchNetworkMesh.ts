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
  /**
   * Maximum angle between the boundary normals that two patches read at the
   * same sample of a non-crease curve, both ends included. A normal crosses
   * the transverse derivative with a difference along the sampled curve. A
   * sample where either vanishes, or where both are parallel, has no normal
   * and is left out.
   */
  readonly maxSmoothTangentGapDeg: number;
  /** Maximum discrete triangle dihedral across crease borders. */
  readonly maxCreaseSeamAngleDeg: number;
  /** Triangles without area. */
  readonly foldedFaces: number;
  /** Interior samples evaluated. */
  readonly evaluations: number;
  /** Bytes of the returned arrays and of both normal work arrays. */
  readonly allocatedBytes: number;
}
