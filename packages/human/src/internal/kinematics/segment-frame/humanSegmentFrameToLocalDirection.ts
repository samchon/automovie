import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** A direction of the figure's frame in the segment's frame: `A^T d`. */
export function humanSegmentFrameToLocalDirection(
  frame: IAutoMovieHumanSegmentFrame,
  d: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    AutoMovieGeometrySolidVector.dot(frame.axes[0], d),
    AutoMovieGeometrySolidVector.dot(frame.axes[1], d),
    AutoMovieGeometrySolidVector.dot(frame.axes[2], d),
  ];
}
