import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** A frame at `origin` with the axes of `parent`: a segment rigid to and parallel with its parent. */
export function humanSegmentFrameParallel(
  origin: AutoMovieVector3Tuple,
  parent: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  return {
    origin,
    axes: [[...parent.axes[0]], [...parent.axes[1]], [...parent.axes[2]]],
  };
}
