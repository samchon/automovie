import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameToLocalDirection } from "./humanSegmentFrameToLocalDirection";

/** A point of the figure's frame in the segment's frame: `A^T (p - o)`. */
export function humanSegmentFrameToLocal(
  frame: IAutoMovieHumanSegmentFrame,
  p: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return humanSegmentFrameToLocalDirection(
    frame,
    AutoMovieGeometrySolidVector.sub(p, frame.origin),
  );
}
