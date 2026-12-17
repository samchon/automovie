/** Anchor evidence of one shell, independent of any pose. */
export interface IGarmentShellBinding {
  /** Array lengths or triangle indices are unusable; every list below is empty. */
  malformed: boolean;

  /** Shell vertex count. */
  count: number;

  /** First render vertex of each anchor, or -1 when unbound. */
  sources: Int32Array;

  /** Second render vertex of each anchor, or -1 when unbound. */
  partners: Int32Array;

  /** Fraction from source to partner of each anchor. */
  blends: Float64Array;

  /** Three shell vertices per triangle in wound order. */
  triangles: Int32Array;

  /** Whether each vertex names a skin vertex or skin edge. */
  anchored: Uint8Array;

  /** Unbound vertices, ascending. */
  unbound: number[];

  /** Triangles of anchored vertices that no single skin triangle holds, ascending. */
  straddling: number[];

  /** Triangles wound against their holder, ascending. */
  reversed: number[];

  /** Skin triangle holding each shell triangle, or -1 when not held. */
  holders: Int32Array;

  /**
   * Oriented area of each held triangle as a fraction of its holder. A share
   * within 1e-12 of zero is degenerate.
   */
  shares: Float64Array;

  /** Directed boundary edges of the held triangles as flat from/to pairs. */
  boundary: number[];

  /** Whether each boundary edge runs along a skin edge of one distinct triangle. */
  borders: boolean[];

  /** Skin points at a corner of a held triangle with positive share, by point. */
  reached: Uint8Array;
}
