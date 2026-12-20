import type { AutoMovieExpressionPreset } from "@automovie/interface";

/*
 * A gaze preset with its factor of each gaze channel, at the channel's place;
 * absent for a channel it does not drive.
 */
export interface IGazePreset {
  preset: AutoMovieExpressionPreset;
  factors: readonly (number | undefined)[];
}
