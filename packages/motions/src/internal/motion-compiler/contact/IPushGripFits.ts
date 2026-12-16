import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPushGripReading } from "./IPushGripReading";

/** Private arm fits at one resolved support, retained only by the placed action. */
export interface IPushGripFits {
  body: IAutoMovieMotionHumanBody;
  pose: IAutoMoviePose;
  arms: Record<AutoMovieHumanSide, IPushGripReading[]>;
}
