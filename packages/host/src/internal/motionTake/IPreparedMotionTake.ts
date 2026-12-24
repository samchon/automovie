import type {
  IAutoMovieCompilerMotion,
  IAutoMovieMotionTake,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/** Verified source and cut references before allocating the motion runtime. */
export interface IPreparedMotionTake {
  /** Canonical production root. */
  root: string;
  /** Reconstructed artifact values to publish after replay admission. */
  take: IAutoMovieMotionTake;
  /** Current authored source. */
  recipe: IAutoMovieHostMotionTakeSource;
  /** Current admitted cut and anchor. */
  cut: IResolvedMotionTakeCut;
  /** Original source if the current take is a branch. */
  parent?: IAutoMovieHostMotionTakeSource;
  /** Original cut and anchor if the current take is a branch. */
  parentCut?: IResolvedMotionTakeCut;
  continuation?: IAutoMovieCompilerMotion.IBranch;
  /** The staging of the branch from the saved second of the original. */
  restaged?: IAutoMovieStagingCompilation;
}
