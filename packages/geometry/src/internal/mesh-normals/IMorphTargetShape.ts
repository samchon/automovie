/** What a morph target stores for each vertex that it shades anew. */
export interface IMorphTargetShape {
  /** The vertices, ascending. */
  indices: number[];

  /** The shift of each from its rest place, XYZ triples. */
  positions: number[];

  /** The change of each one's unit normal, XYZ triples. */
  normals: number[];
}
