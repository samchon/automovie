import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";

/** A side of the stance the performer is entered in. */
export interface IAutoMovieMotionHumanSideRuleStance {
  readonly type: "stance";

  /**
   * The foot that stands farther along the heading, or the other one.
   *
   * A lifted foot leads a foot that bears.
   */
  readonly foot: "lead" | "rear";

  /** Resolve a level stance. An unresolved tie refuses this side read. */
  readonly otherwise?: IAutoMovieMotionHumanSideRule;
}
