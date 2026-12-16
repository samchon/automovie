/**
 * Pattern and physical keys encode an unordered skin edge as min * stride
 * + max. Equal endpoints denote a vertex. Pattern keys use the original
 * skin rows and physical keys use their accepted seam representatives.
 */
export interface IUnderwearCorrespondence {
  /** Number of skin rows before welding. */
  readonly stride: number;
  /** Pattern to physical key. Omitted entries map to themselves. */
  readonly welded: ReadonlyMap<number, number>;
  /**
   * Pattern keys at a physical point, in first-use order. Each subsequent
   * key stitches to the first. An omitted group contains its own key alone.
   */
  readonly patterns: ReadonlyMap<number, readonly number[]>;
  /**
   * One render vertex per physical anchor on this stretch layer. The
   * shell's sources and partners give the inverse edge at that vertex.
   */
  readonly render: ReadonlyMap<number, number>;
}
