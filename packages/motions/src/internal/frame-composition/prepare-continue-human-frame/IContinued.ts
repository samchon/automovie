import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseState,
} from "@automovie/interface";

import type { Samples as PrepareContinueHumanFrameSamples } from "./Samples";

/** A state, and what its rates were read from. */
export interface IContinued {
  /** The state. */
  state: IAutoMoviePoseState;

  /** The continued samples: the instant, then one and two steps from it. */
  samples: PrepareContinueHumanFrameSamples;

  /** The posture shown at the instant. */
  posture: IAutoMovieMotionHumanPosture;
}
