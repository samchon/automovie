import type {
  AutoMovieHumanSide,
  IAutoMovieFootfall,
} from "@automovie/interface";

import type { ITravelPose } from "./ITravelPose";
import type { ITravelClock } from "./ITravelClock";

export interface ITravelTrack {
  readonly sweep?: { readonly clock: ITravelClock; readonly drop: number };
  readonly footfalls: readonly (Pick<IAutoMovieFootfall, "point" | "time" | "velocity"> & {
    readonly side: AutoMovieHumanSide;
  })[];
  at(elapsed: number): ITravelPose;
}
