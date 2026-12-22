/**
 * Closed skin of one person.
 *
 * Positions are metres in the skin's frame: X forward, Y up, Z right.
 */
export interface IHumanSurface {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly indices: Uint32Array;
  /** Part names. A reflected part ends in `.right`. */
  readonly parts: readonly string[];
  /** Part that shapes each vertex most, as an index into `parts`. */
  readonly owners: Int32Array;
  /** Sketch number along that part and share around it, per vertex. */
  readonly charts: Float64Array;
}
