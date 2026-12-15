import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IAutoMovieMotionTakeProvenance } from "@automovie/interface";

/** Resolved dependencies for the production motion take. */
export interface IMotionTakeSourceRecord {
  recipe: IAutoMovieHostMotionTakeSource;
  provenance: IAutoMovieMotionTakeProvenance;
}
