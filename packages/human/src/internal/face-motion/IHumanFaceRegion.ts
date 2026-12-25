/** The skin of a head as the laws of the face read it (`readHumanFaceRegion`). */
export interface IHumanFaceRegion {
  /** The vertices of the outer skin that the head or its jaw moves. */
  readonly vertices: Int32Array;

  /** What of each of them the head and its jaw move together, 0 to 1. */
  readonly head: Float64Array;

  /** The lip that each of them belongs to beside the mouth, +1 or -1, and 0 elsewhere. */
  readonly lips: Int8Array;

  /** The vertices of the mouth's lining, which follows the lips. */
  readonly lining: number[];

  /** The lip of each vertex of the whole skin that a path over the skin joins to a rim, else 0. */
  readonly lipSides: Int8Array;
}
