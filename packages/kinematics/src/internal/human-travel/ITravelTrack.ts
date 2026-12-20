import type {
  AutoMovieHumanSide,
  IAutoMovieFootfall,
} from "@automovie/interface";

import type { ITravelPose } from "./ITravelPose";

export interface ITravelTrack {
  readonly footfalls: readonly (Pick<IAutoMovieFootfall, "point" | "time" | "velocity"> & {
    readonly side: AutoMovieHumanSide;
  })[];
  at(elapsed: number): ITravelPose;
}
