import type { IAutoMovieTrack } from "@automovie/interface";

import type { AutoMovieMotionTargetPath } from "./AutoMovieMotionTargetPath";

/** Decoded output values and sampler dimensions for one channel. */
export interface IValidateMotionOutputProps {
  path: string;
  targetPath: AutoMovieMotionTargetPath;
  interpolation: IAutoMovieTrack["interpolation"];
  keyframes: number;
  values: number[];
}
