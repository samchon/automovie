import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanFallPath as IPrepareHumanFallHumanFallPath } from "../human-reaction/fall/prepare-human-fall/IHumanFallPath";

/** A fall's entry posture and its prepared path. */
export interface IPreparedFallAt {
  entry: IAutoMovieMotionHumanPosture;
  path: IPrepareHumanFallHumanFallPath;
}
