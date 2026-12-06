/**
 * A weapon and its distance from a striking one.
 */
export interface INearest {
  /** The weapon's id. */
  id: string;

  /** The distance, metres. */
  distance: number;
}
