import type { IAutoMovieMotionPropMount } from "../../entity/prop/IAutoMovieMotionPropMount";

/**
 * A prop mounted on another prop's point
 * (`IAutoMovieMotionHumanActionPlan.mounts`).
 */
export interface IAutoMovieMotionHumanAuthoringMount
  extends IAutoMovieMotionPropMount {
  /** The variant's tag. */
  type: "mount";
}
