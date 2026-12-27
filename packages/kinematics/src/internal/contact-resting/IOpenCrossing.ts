/** Two seconds between which two things get from apart to overlapping without a second at which they touch. */
export interface IOpenCrossing {
  /** The last second at which they are apart. */
  readonly apart: number;

  /** The first one at which they overlap. */
  readonly overlaps: number;

  /** Metres between both when they are apart last. */
  readonly gap: number;
}
