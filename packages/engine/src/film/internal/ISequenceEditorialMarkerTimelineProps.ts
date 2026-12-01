import type { IAutoMoviePreparePlaybackTimeline } from "@automovie/interface";
import type { ISequenceEditorialMarkerTimelinePropsShotByIdEntry } from "./ISequenceEditorialMarkerTimelinePropsShotByIdEntry";

/** The `props` argument of `sequenceEditorialMarkerTimeline`. */
export interface ISequenceEditorialMarkerTimelineProps {
  /** Playback entries of the prepared cut on the output clock. */
  timeline: Pick<
    IAutoMoviePreparePlaybackTimeline.IResult["timeline"],
    "entries"
  >;

  /** Prepared source shots keyed by shot id. */
  shotById: ReadonlyMap<
    string,
    ISequenceEditorialMarkerTimelinePropsShotByIdEntry
  >;
}
