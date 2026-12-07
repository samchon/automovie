/**
 * A role's cue and the film second it must fall on.
 */
export interface ICue {
  /**
   * The event's name.
   */
  name: string;

  /**
   * Its film second.
   */
  time: number;
}
