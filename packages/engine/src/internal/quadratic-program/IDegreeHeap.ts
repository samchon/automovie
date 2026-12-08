/** Heap of vertices by live graph degree, then ordinal. */
export interface IDegreeHeap {
  /** The vertex at each heap position. */
  heap: number[];

  /** The degree of each vertex. */
  degrees: Int32Array;

  /** The heap position of each vertex. */
  positions: Int32Array;
}
