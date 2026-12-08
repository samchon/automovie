import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** A direction of the segment's frame in the figure's frame: `A q`. */
export function humanSegmentFrameToWorldDirection(
  frame: IAutoMovieHumanSegmentFrame,
  q: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const [x, y, z]: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] = frame.axes;
  return [
    x[0] * q[0] + y[0] * q[1] + z[0] * q[2],
    x[1] * q[0] + y[1] * q[1] + z[1] * q[2],
    x[2] * q[0] + y[2] * q[1] + z[2] * q[2],
  ];
}
