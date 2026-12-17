import type { IAutoMovieMotionTakeProvenance } from "@automovie/interface";

import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";

/** Resolved dependencies for the production motion take. */
export interface IMotionTakeSourceRecord {
  recipe: IAutoMovieHostMotionTakeSource;
  provenance: IAutoMovieMotionTakeProvenance;
}
