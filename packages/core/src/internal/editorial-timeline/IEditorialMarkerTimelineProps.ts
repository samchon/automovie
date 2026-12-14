import type { IAutoMoviePreparePlaybackTimeline } from "@automovie/interface";

import type { IMarkedShot } from "./IMarkedShot";

/** The `props` argument of `sequenceEditorialMarkerTimeline`. */
export interface IEditorialMarkerTimelineProps {
  /** Playback entries of the prepared cut on the output clock. */
  timeline: Pick<
    IAutoMoviePreparePlaybackTimeline.IResult["timeline"],
    "entries"
  >;

  /** Prepared source shots keyed by shot id. */
  shotById: ReadonlyMap<
    string,
    IMarkedShot
  >;
}
