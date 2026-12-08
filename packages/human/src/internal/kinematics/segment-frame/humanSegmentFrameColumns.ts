import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** The frame whose axes are the columns of `m`. */
export function humanSegmentFrameColumns(
  origin: AutoMovieVector3Tuple,
  m: AutoMovieMatrix3Tuple,
): IAutoMovieHumanSegmentFrame {
  return {
    origin,
    axes: [
      [m[0][0], m[1][0], m[2][0]],
      [m[0][1], m[1][1], m[2][1]],
      [m[0][2], m[1][2], m[2][2]],
    ],
  };
}
