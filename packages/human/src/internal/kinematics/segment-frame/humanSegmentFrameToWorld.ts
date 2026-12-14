import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameToWorldDirection } from "./humanSegmentFrameToWorldDirection";

/** A point of the segment's frame in the figure's frame: `o + A q`. */
export function humanSegmentFrameToWorld(
  frame: IAutoMovieHumanSegmentFrame,
  q: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.add(
    frame.origin,
    humanSegmentFrameToWorldDirection(frame, q),
  );
}
