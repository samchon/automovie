import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IMeetingClaspCandidate } from "./IMeetingClaspCandidate";

export interface IMeetingClaspCandidates {
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[];
  fits: readonly IMeetingClaspCandidate[];
}
