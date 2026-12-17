/** Edge anchors and a separate opaque stretch shell in model metres. */
export interface IUnderwearShell {
  /** The requested garment cut. */
  name: string;
  /** Mutable XYZ triples in model metres, initially offset from the neutral skin. */
  positions: number[];
  /** Outward triangles indexing the garment vertices. */
  indices: number[];
  /** One linear RGB triple per vertex, including the trim. */
  colors: number[];
  /** First skin vertex of each anchor in the input wearer's row order. */
  sources: number[];
  /** Second skin vertex, equal to the first at an uncut vertex. */
  partners: number[];
  /** Interpolation fractions from sources to partners, zero for a vertex anchor. */
  blends: number[];
}
