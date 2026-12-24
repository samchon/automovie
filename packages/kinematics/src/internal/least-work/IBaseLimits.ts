/** What the rig allows one coordinate, in its own unit. `null` where it states nothing. */
export interface IBaseLimits {
  /** Per second. */
  readonly speed: number | null;

  /** Per second squared. */
  readonly acceleration: number | null;
}
