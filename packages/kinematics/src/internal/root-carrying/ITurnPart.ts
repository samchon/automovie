import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMassGroup } from "../mass-leading/IMassGroup";

/** A time in which the root turns by one rule. */
export interface ITurnPart {
  readonly interval: IAutoMovieMotionInterval;

  /** The turn that lies on the movement so far, or a flight that replaces it. */
  readonly by: IAutoMovieQuaternion | IAutoMovieStagedCurve;

  /** What holds the root then, or `null` in the air. */
  readonly phase: IMassGroup.IPhase | null;
}
