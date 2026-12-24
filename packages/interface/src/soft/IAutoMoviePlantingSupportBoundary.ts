import type { IAutoMoviePlantingSupportFace } from "./IAutoMoviePlantingSupportFace";

/** Environment boundary the planting is trained against. */
export interface IAutoMoviePlantingSupportBoundary extends IAutoMoviePlantingSupportFace {
  /** Discriminator. */
  kind: "boundary";

  /** Boundary id inside the owning environment. */
  boundary: string;
}
