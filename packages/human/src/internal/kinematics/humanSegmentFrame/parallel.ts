import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

export function parallel(
  origin: AutoMovieVector3Tuple,
  parent: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  return {
    origin,
    axes: [[...parent.axes[0]], [...parent.axes[1]], [...parent.axes[2]]],
  };
}
