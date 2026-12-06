/**
 * The action seconds a limb is closed over.
 */
export interface IClosedLimbWindow {
  /** The first. */
  start: number;

  /** The one it is open again at. */
  end: number;
}
