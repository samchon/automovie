import type {
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeProvenance,
} from "@automovie/interface";

import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";

/** Resolved dependencies for the production motion take. */
export interface IMotionTakeSourceRecord {
  /** The module and the name of its export that built the recipe. */
  source: IAutoMovieMotionTake["source"];
  recipe: IAutoMovieHostMotionTakeSource;
  provenance: IAutoMovieMotionTakeProvenance;
}
