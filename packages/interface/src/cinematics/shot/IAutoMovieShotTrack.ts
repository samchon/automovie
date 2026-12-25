import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Evaluate at each requested film instant without playback history. */
export interface IAutoMovieShotTrack {
  readonly type: "track";
  readonly location?: IAutoMovieCompilerLocation;
}
