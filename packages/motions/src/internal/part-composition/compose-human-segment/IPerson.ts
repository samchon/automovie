import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { ISegment as IComposeHumanSegmentSegment } from "./ISegment";

/** What a composition reads of a person. */
export interface IPerson
  extends Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "overlays" | "holds" | "layers"
  > {
  /** The placed actions. */
  segments: readonly IComposeHumanSegmentSegment[];
}
