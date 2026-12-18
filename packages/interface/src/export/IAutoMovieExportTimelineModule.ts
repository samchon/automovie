import type { IAutoMovieExportTimeline } from "./IAutoMovieExportTimeline";

/** Named export of a production module that delivers its cut to an editor. */
export interface IAutoMovieExportTimelineModule {
  /** The finished cut and the media its clips reference. */
  readonly exportTimeline: IAutoMovieExportTimeline;
}
