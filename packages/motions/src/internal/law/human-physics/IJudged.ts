/**
 * Whether an action's balance is judged.
 */
export interface IJudged {
  /**
   * Whether it is at a film second.
   */
  at(t: number): boolean;
}
