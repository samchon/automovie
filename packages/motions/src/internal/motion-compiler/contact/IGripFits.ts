import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IGripReading } from "./IGripReading";

/** Private arm fits at one resolved support, retained only by the placed action. */
export interface IGripFits {
  body: IAutoMovieMotionHumanBody;
  pose: IAutoMoviePose;
  arms: Record<AutoMovieHumanSide, IGripReading[]>;
}
