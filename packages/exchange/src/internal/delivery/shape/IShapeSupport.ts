/**
 * Inverse sparse correspondence. Rows for vertex v occupy offsets[v] through
 * offsets[v + 1] exclusively. Each pair addresses one source target and row.
 */
export interface IShapeSupport {
  offsets: Uint32Array;
  slots: Uint32Array;
  rows: Uint32Array;
}
