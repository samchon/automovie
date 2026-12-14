import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read a moving segment by elapsed seconds on the slide clock. */
export interface IPhysicalPropSlideSegment {
  position: (t: number) => IAutoMovieVector3;
  at: (t: number) => IAutoMovieMotionFrameSample;
}
