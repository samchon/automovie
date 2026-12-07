import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** The axes as the columns of a matrix. */
export function humanSegmentFrameMatrix(
  frame: IAutoMovieHumanSegmentFrame,
): AutoMovieMatrix3Tuple {
  const [x, y, z]: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] = frame.axes;
  return [
    [x[0], y[0], z[0]],
    [x[1], y[1], z[1]],
    [x[2], y[2], z[2]],
  ];
}
