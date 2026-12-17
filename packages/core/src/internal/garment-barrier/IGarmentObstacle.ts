/** A surface that a settling cloth may not touch and that never moves. */
export interface IGarmentObstacle {
  /** World `XYZ` triples in metres. */
  readonly positions: ArrayLike<number>;

  /** Vertex triples. */
  readonly indices: ArrayLike<number>;

  /** Smallest distance from the surface to the middle of the cloth, in metres. */
  readonly clearance: number;
}
