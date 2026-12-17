/** Wearer triangles over physical points. */
export interface IGarmentWearerTopology {
  /** Render vertex count. */
  vertices: number;

  /** Physical point count. */
  points: number;

  /** Physical point of each render vertex. */
  physical: Int32Array;

  /** Lowest render vertex of each physical point. */
  rows: Int32Array;

  /** Three render vertices per triangle in wound order. */
  corners: Int32Array;

  /** Three physical points per triangle in wound order. */
  faces: Int32Array;

  /** Whether each triangle has three distinct points. A collapsed one joins no fan. */
  distinct: Uint8Array;

  /** Start of each point's fan in `fans`, with one trailing end. */
  start: Int32Array;

  /** Distinct triangles grouped by point in ascending order. */
  fans: Int32Array;
}
