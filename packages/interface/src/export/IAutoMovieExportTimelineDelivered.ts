/**
 * Read the finished film with its transitions and retiming already applied.
 */
export interface IAutoMovieExportTimelineDelivered {
  /** Media binding discriminant. */
  readonly type: "delivered";

  /** Film file relative to the timeline file, with forward slashes. */
  readonly path: string;
}
