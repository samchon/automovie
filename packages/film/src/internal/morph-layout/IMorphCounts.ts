/** What one drawn piece stores of its morph targets. */
export interface IMorphCounts {
  /** Vertices that the piece draws. */
  readonly vertices: number;
  /** Targets that change the piece. */
  readonly targets: number;
  /** Position changes that are not zero, over all targets. */
  readonly positions: number;
  /** Normal changes that are not zero, over all targets. */
  readonly normals: number;
}
