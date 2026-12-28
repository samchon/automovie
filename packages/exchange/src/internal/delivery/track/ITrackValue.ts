/** What one source value of an animated property holds. */
export interface ITrackValue {
  /** Numbers in the value, or null where the source decides. */
  readonly components: number | null;
  /** Whether a cubic curve between two keys has to stay above zero. */
  readonly positive: boolean;
}
