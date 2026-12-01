/** An end lies on a floor but closer than the radius to one of its edges. */
export interface IAutoMovieBuiltRouteCramped {
  /** Selects a refusal. */
  success: false;

  /** Selects the cramped refusal. */
  type: "cramped";

  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;

  /**
   * The end's largest distance in metres to the nearest edge, over the
   * walkable surfaces holding it.
   */
  clearance: number;

  /** What is wrong. */
  reason: string;

  /** How to fix it. */
  remedy: string;
}
