/**
 * A walk's clock held at its toe-offs.
 */
export interface IHeldClock {
  /**
   * The walk's own second at a film second, the film second inside a pause
   * giving its toe-off.
   */
  walk: (t: number) => number;

  /**
   * The film second of a walk second, every pause before it added, and a pause
   * that begins at it too when the walk is leaving.
   */
  film: (t: number, leaving: boolean) => number;
}
