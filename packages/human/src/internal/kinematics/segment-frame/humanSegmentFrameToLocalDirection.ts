import { AutoMovieCoreSolidVector } from "@automovie/core";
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
    AutoMovieCoreSolidVector.dot(frame.axes[0], d),
    AutoMovieCoreSolidVector.dot(frame.axes[1], d),
    AutoMovieCoreSolidVector.dot(frame.axes[2], d),
  ];
}
