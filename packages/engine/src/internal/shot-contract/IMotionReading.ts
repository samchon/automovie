import type {
  IAutoMovieMotion,
  IAutoMovieTransform,
} from "@automovie/interface";

/** One skeletal motion with its prepared root-transform reader. */
export interface IMotionReading {
  motion: IAutoMovieMotion;
  rootAt: (t: number) => IAutoMovieTransform | null;
}
