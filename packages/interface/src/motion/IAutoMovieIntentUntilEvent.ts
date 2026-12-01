/** Cut at one of the intent's own named events. */
export interface IAutoMovieIntentUntilEvent {
  /** Discriminator for an event of this intent. */
  type: "event";
  /** Event name in this intent's timing. */
  event: string;
}
