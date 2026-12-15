/** A frame carried by a performer: their placed root and heading. */
export interface IAutoMovieMotionHumanFormationGuide {
  /** The discriminator. */
  kind: "guide";

  /** The guide performer, composed before the members who read it. */
  subject: string;
}
