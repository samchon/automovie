import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IHumanFallPath as IPrepareHumanFallHumanFallPath } from "../human-reaction/fall/prepare-human-fall/IHumanFallPath";

export interface IPreparedFallAt {
  entry: IAutoMovieMotionHumanPosture;
  path: IPrepareHumanFallHumanFallPath;
}
