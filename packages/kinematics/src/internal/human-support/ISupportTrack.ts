import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";

export interface ISupportTrack {
  readonly contacts: readonly Reader.IContact[];
  readonly footfalls: readonly Reader.IFootfall[];
  readonly knots: readonly number[];
  at(second: number, left: boolean): ITravelPose;
}
