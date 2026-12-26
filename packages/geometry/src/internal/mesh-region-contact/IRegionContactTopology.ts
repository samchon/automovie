/** Rest connectivity used by every posed penetration-depth query. */
export interface IRegionContactTopology {
  /** Three source vertices per triangle. */
  readonly indices: Int32Array;

  /** Dominant region of each triangle. */
  readonly triangleRegions: Int32Array;

  /** Region of each source vertex. */
  readonly vertexRegions: Int32Array;

  /** First vertex sharing the same physical point, including across seams. */
  readonly representatives: Int32Array;

  /** First copy in each region other than a physical point's first region. */
  readonly regionalCopies: ReadonlyMap<number, ReadonlyMap<number, number>>;

  /** Half-open runs of incident corners, indexed by representative. */
  readonly offsets: Int32Array;

  /** Corner indices into the triangle index buffer. */
  readonly corners: Int32Array;

  /** Triangles grouped by their dominant region. */
  readonly regionTriangles: readonly Int32Array[];

  /** One for each triangle of a connected surface that bounds a volume, else zero. */
  readonly closed: Uint8Array;
}
