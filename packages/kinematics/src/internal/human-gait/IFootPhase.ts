import type { IAutoMovieMotionHumanContactWindow, IAutoMovieVector3 } from "@automovie/interface";

/** A part of a foot's bearing in which one point of the sole holds its place. */
export interface IFootPhase {
  start: number;
  end: number;

  /** The point in the ankle's frame. */
  point: IAutoMovieVector3;

  kind: IAutoMovieMotionHumanContactWindow["kind"];

  /** The bearing it belongs to. */
  bearing: number;
}
