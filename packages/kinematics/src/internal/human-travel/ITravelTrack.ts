import type {
  AutoMovieHumanSide,
  IAutoMovieFootfall,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITravelClock } from "./ITravelClock";
import type { ITravelPose } from "./ITravelPose";

export interface ITravelTrack {
  /** The hull of `pelvis` holds the pelvis, which sinks by at most `drop`, and an ankle rises by at most `rise`. */
  readonly sweep?: {
    readonly clock: ITravelClock;
    readonly drop: number;
    readonly rise: number;
    readonly pelvis: readonly IAutoMovieVector3[];
  };
  readonly footfalls: readonly (Pick<IAutoMovieFootfall, "point" | "time" | "velocity"> & {
    readonly side: AutoMovieHumanSide;
  })[];
  at(elapsed: number): ITravelPose;
}
