/** Polyline guides of one draped cut. */
export interface IHumanHairStrands {
  /** Points of every guide from root to tip, three numbers each, figure metres. */
  readonly points: Float64Array;

  /**
   * First point of each guide, then the total count.
   *
   * @minItems 2
   */
  readonly starts: Uint32Array;

  /** Outward unit skin normal at each guide's root, three numbers each. */
  readonly normals: Float64Array;
}
