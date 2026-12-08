import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { humanSegmentFrameMatrix } from "./humanSegmentFrameMatrix";
import { humanSegmentFrameMultiply } from "./humanSegmentFrameMultiply";
import { humanSegmentFrameToLocal } from "./humanSegmentFrameToLocal";
import { humanSegmentFrameTranspose } from "./humanSegmentFrameTranspose";

/** `child` written in `parent`'s frame: its origin `A_p^T (o_c - o_p)` and its rotation `A_p^T A_c`. */
export function humanSegmentFrameRelative(
  parent: IAutoMovieHumanSegmentFrame,
  child: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame.IRelativeResult {
  return {
    offset: humanSegmentFrameToLocal(parent, child.origin),
    rotation: humanSegmentFrameMultiply(
      humanSegmentFrameTranspose(humanSegmentFrameMatrix(parent)),
      humanSegmentFrameMatrix(child),
    ),
  };
}
