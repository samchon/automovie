import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
    AutoMovieEngineSolidVector.dot(frame.axes[0], d),
    AutoMovieEngineSolidVector.dot(frame.axes[1], d),
    AutoMovieEngineSolidVector.dot(frame.axes[2], d),
  ];
}
