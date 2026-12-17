import type { IAutoMovieMotionHumanAffect } from "../expression/IAutoMovieMotionHumanAffect";

/** Shown affect, such as a laugh or a sigh, over whatever a person does. */
export interface IAutoMovieMotionHumanLayerAffect {
  /** The variant's tag. */
  type: "affect";

  /** The displays, in any order. Overlapping ones add. */
  displays: readonly IAutoMovieMotionHumanAffect.IDisplay[];
}
