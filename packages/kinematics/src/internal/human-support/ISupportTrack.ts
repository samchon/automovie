import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";

export interface ISupportTrack {
  /** Validated ballistic intervals in film seconds, before clipping to playback. */
  readonly airborne?: readonly Reader.IAction["interval"][];
  readonly contacts: readonly Reader.IContact[];
  readonly footfalls: readonly Reader.IFootfall[];
  readonly knots: readonly number[];
  /** World speed bound in m/s for a solid of the given radius about the bone origin. */
  footSpeed?(
    bone: AutoMovieHumanoidBone,
    radius: number,
    start: number,
    end: number,
  ): number | null;
  at(second: number, left: boolean): ITravelPose;
}
