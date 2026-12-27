/** The closed surface round a room, its corners packed once for sweeps along any direction. */
export interface IVesselFaces {
  /** Each corner that a triangle uses, three numbers each, metres. */
  readonly vertices: Float64Array;

  /** Three corners for each triangle, outward. */
  readonly corners: Int32Array;

  /** Half the cross product of two edges of each triangle, three numbers each, square metres. */
  readonly areas: Float64Array;

  /** Cubic metres. */
  readonly volume: number;
}
