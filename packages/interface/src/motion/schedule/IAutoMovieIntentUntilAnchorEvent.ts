/** Cut at a named event of an earlier anchor or cue track. */
export interface IAutoMovieIntentUntilAnchorEvent {
  /** Discriminator for an event from another anchor or cue track. */
  type: "anchor-event";
  /** Earlier placed intent's anchor or cue track id. */
  of: string;
  /** Event name in that anchor or track. */
  event: string;
  /** Zero-based occurrence among events with this name; defaults to zero. */
  index?: number;
}
