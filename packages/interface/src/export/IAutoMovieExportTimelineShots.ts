import type { IAutoMovieExportTimeline } from "./IAutoMovieExportTimeline";

/** Every clip reads its shot's own take and keeps its trim and handles. */
export interface IAutoMovieExportTimelineShots {
  /** Media binding discriminant. */
  readonly type: "shots";

  /** Take per shot id. A null or absent shot becomes a missing reference. */
  readonly shots: Readonly<Record<string, IAutoMovieExportTimeline.IShot | null>>;
}
