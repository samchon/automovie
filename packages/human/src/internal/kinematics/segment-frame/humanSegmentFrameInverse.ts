import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameColumns } from "./humanSegmentFrameColumns";
import { humanSegmentFrameMatrix } from "./humanSegmentFrameMatrix";
import { humanSegmentFrameMultiplyVector } from "./humanSegmentFrameMultiplyVector";
import { humanSegmentFrameTranspose } from "./humanSegmentFrameTranspose";

/** The inverse rigid transform: the figure's frame written in the segment's frame, so `compose(frame, inverse(frame))` is the identity. */
export function humanSegmentFrameInverse(
  frame: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  const m: AutoMovieMatrix3Tuple = humanSegmentFrameTranspose(
    humanSegmentFrameMatrix(frame),
  );
  return humanSegmentFrameColumns(
    AutoMovieGeometrySolidVector.scale(
      humanSegmentFrameMultiplyVector(m, frame.origin),
      -1,
    ),
    m,
  );
}
