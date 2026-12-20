/** The performer's preferred hand or foot, or the other one. */
export interface IAutoMovieMotionHumanSideRuleDominant {
  readonly type: "dominant";

  /** The limb whose preference decides. */
  readonly limb: "hand" | "foot";

  /** The person whose preference decides; the performer when absent. */
  readonly of?: string;

  /** Take the side that is not preferred. */
  readonly other?: true;
}
