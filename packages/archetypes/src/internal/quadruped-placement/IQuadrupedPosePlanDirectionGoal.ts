import type { IAutoMovieVector3 } from "@automovie/interface";

/** A target for an axial bar: an authored nonzero world direction. */
export interface IQuadrupedPosePlanDirectionGoal {
  /** Selects a direction target. */
  kind: "direction";

  /** The direction the bar points in the world; nonzero. */
  direction: IAutoMovieVector3;
}
