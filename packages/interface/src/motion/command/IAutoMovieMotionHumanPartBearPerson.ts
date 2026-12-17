import type { IAutoMovieMotionHumanBearing } from "../human/templates/interaction/IAutoMovieMotionHumanBearing";

/**
 * Rest one person's weight on others and take it off again: on a back, in the
 * arms, on clasped hands, between two helpers or dragged along the floor.
 *
 * Every performer of the group names its own role and the same keys, so the
 * group is fitted once and each role reads that one fit.
 */
export interface IAutoMovieMotionHumanPartBearPerson<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "bearPerson";

  /** The role, the performers, the borne body's keys, its load and the window. */
  readonly props: Omit<IAutoMovieMotionHumanBearing.ICouple<Instant>, "phases">;
}
