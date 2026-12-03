import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

export interface IHumanClearanceObstacleReader {
  profile: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[];
  read: (t: number) => readonly IAutoMovieMotionHumanColliders.IExternal[];
}
