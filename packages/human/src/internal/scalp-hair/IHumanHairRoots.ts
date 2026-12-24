/** Follicles of one head, in an order whose every leading share covers it. */
export interface IHumanHairRoots {
  /**
   * Number of follicles.
   *
   * @type uint32
   * @minimum 1
   */
  readonly count: number;

  /** Places on the skin, three numbers each, figure metres. */
  readonly positions: Float64Array;

  /** Unit outward skin normals, three numbers each. */
  readonly normals: Float64Array;

  /** Distances inside the hairline, metres. */
  readonly edges: Float64Array;

  /** Stream states. */
  readonly keys: Uint32Array;
}
