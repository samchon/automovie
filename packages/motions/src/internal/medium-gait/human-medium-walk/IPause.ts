/**
 * One pause of the walk's clock: the toe-off it holds, the film seconds it
 * begins and ends at, and the pause taken before it.
 */
export interface IPause {
  /** The toe-off it holds, walk seconds. */
  off: number;

  /** The film second it begins at. */
  start: number;

  /** The film second it ends at. */
  end: number;

  /** The seconds paused before it. */
  before: number;
}
