import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** The capsule of a digit's segment where it lies, in the frame of its own hand. */
export interface IJoiningCore {
  readonly ends: readonly [Vector, Vector];
  readonly radius: number;
}
