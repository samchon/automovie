/**
 * A group dance's repeats, timing variation and counts.
 */
export interface IGroupDanceCount {
  /**
   * The whole repeats, one by default.
   */
  repeats: number;

  /**
   * The greatest per-dancer offset, seconds, 0.02 by default.
   */
  vary: number;

  /**
   * The beats: four a conga repeat, eight a line or circle repeat.
   */
  counts: number;
}
