/** Rest skin triangles and the material chart of each vertex. */
export interface IHumanLashSurface {
  /** Rest positions, three per vertex, metres. */
  readonly positions: ArrayLike<number>;

  /** Triangles, three vertices each. */
  readonly indices: ArrayLike<number>;

  /** Owner, station and angle per vertex. */
  readonly coordinates: ArrayLike<number>;

  /** Chart names addressed by the first coordinate. */
  readonly owners: readonly string[];
}
