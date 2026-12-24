import type {
  IAutoMovieConstraintError,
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
  /** Every input that is no longer the one of the saved take. None without a saved take. */
  changes: readonly IAutoMovieConstraintError[];
}
