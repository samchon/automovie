/**
 * Where the toe-off reach crosses the contact length, and how far from it a
 * push is certain to fall on its side.
 */
export interface IRunToeOffCrossing {
  /** The push whose reach meets the contact length, degrees. */
  root: number;

  /**
   * The half-width around `root`, degrees, outside which a push below it
   * reaches past the contact length and one above it falls short, whatever
   * the rounding of the reach or of the closed form.
   */
  band: number;
}
