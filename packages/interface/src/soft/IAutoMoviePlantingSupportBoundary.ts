/** Environment boundary the planting is trained against. */
export interface IAutoMoviePlantingSupportBoundary {
  /** Discriminator. */
  kind: "boundary";

  /** Boundary id inside the owning environment. */
  boundary: string;
}
