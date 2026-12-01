import { IAutoMovieShot } from "@automovie/interface";

/**
 * The `shotById` of the `props` argument of
 * `sequenceEditorialMarkerTimeline`.
 */
export interface ISequenceEditorialMarkerTimelinePropsShotByIdEntry {
  /** Source shot whose duration and markers are projected. */
  shot: Pick<IAutoMovieShot, "duration" | "editorialMarkers">;
}
