/** A flat piece as it lies on the tube around a part. */
export interface IGarmentStrip {
  readonly id: string;
  readonly layer: number;

  /** Angle about the line, from `side` over `front`, at which the plane of the piece passes it. */
  readonly azimuth: number;

  /** Draw vertices of the piece. */
  readonly draws: readonly number[];

  /** Level of each of them, and its way round from the place where the plane passes the line. */
  readonly levels: ReadonlyMap<number, number>;
  readonly ways: ReadonlyMap<number, number>;

  /** Least and greatest way round at each section. The least exceeds the greatest where the piece has no cloth. */
  readonly least: Float64Array;
  readonly most: Float64Array;
}
